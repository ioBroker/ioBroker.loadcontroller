import { Adapter, type AdapterOptions } from '@iobroker/adapter-core';
import type { LoadControllerAdapterConfig } from './types';

class LoadController extends Adapter {
    declare config: LoadControllerAdapterConfig;
    private controlInterval: NodeJS.Timeout | null = null;
    private values: { [oid: string]: number } = {};
    private onStates: { [oid: string]: boolean } = {};
    private factor: { [oid: string]: number } = {};
    private controlledLoads: Set<string> = new Set();

    public constructor(options: Partial<AdapterOptions> = {}) {
        super({
            ...options,
            name: 'loadcontroller',
        });
        this.on('stateChange', this.onStateChange);
        this.on('ready', this.onReady);
        this.on('unload', this.onUnload);
    }

    onStateChange = (id: string, state: ioBroker.State | null | undefined): void => {
        if (state && !state.ack) {
            this.log.debug(`state ${id} changed: ${state.val} (ack = ${state.ack})`);
            if (id in this.onStates) {
                this.onStates[id] = !!state.val;
            } else if (id in this.factor) {
                this.values[id] =
                    (typeof state.val === 'number' ? state.val : parseFloat(state.val as string)) *
                    (this.factor[id] || 1);
            }
            this.controlLoads().catch((e: Error) => this.log.error(`Error controlling loads: ${e.message}`));
        }
    };

    async controlLoads(): Promise<void> {
        let totalLoad = 0; // in W
        // most important loads are on the top of the list, so we turn them off last
        for (const load of this.config.loads) {
            if ((load.oidOn && this.onStates[load.oidOn]) || (!load.oidOn && !load.controllable)) {
                if (load.oidPower && this.values[load.oidPower]) {
                    totalLoad += this.values[load.oidPower];
                } else if (load.estimatedPower) {
                    totalLoad += parseFloat(load.estimatedPower as string);
                }
                if (load.controllable) {
                    if (totalLoad > (this.config.maxLoad as number)) {
                        this.controlledLoads.add(load.oidOn);
                        this.log.info(
                            `Total load ${totalLoad}W exceeds maxLoad ${this.config.maxLoad}W, turning off ${load.name}`,
                        );
                        await this.setForeignStateAsync(load.oidOn, false);
                        this.onStates[load.oidOn] = false;
                    } else {
                        this.log.debug(
                            `Total load ${totalLoad}W is within maxLoad ${this.config.maxLoad}W, keeping ${load.name} on`,
                        );
                    }
                }
            }
        }
    }

    /**
     * Is called when databases are connected and adapter received configuration.
     */
    private onReady = async (): Promise<void> => {
        // Initialize your adapter here
        this.log.info('Starting loadcontroller adapter');

        this.config.maxLoad = parseFloat(this.config.maxLoad as string);

        // subscribe on all meter states
        for (const load of this.config.loads) {
            if (load.enabled !== false && (load.oidOn || !load.controllable)) {
                if (load.oidOn) {
                    this.onStates[load.oidOn] = false;
                }
                if (load.oidOn) {
                    await this.subscribeForeignStatesAsync(load.oidOn);
                    const state = await this.getForeignStateAsync(load.oidOn);
                    if (state) {
                        this.onStates[load.oidOn] = !!state.val;
                    }
                }

                if (load.oidPower) {
                    await this.subscribeForeignStatesAsync(load.oidPower);
                    const obj = await this.getForeignObjectAsync(load.oidPower);
                    if (obj?.common?.unit) {
                        if (obj.common.unit === 'W') {
                            this.factor[load.oidPower] = 1;
                        } else if (obj.common.unit === 'kW') {
                            this.factor[load.oidPower] = 1000;
                        } else {
                            this.log.debug(`Unknown unit ${obj.common.unit} for ${load.oidPower}, assuming W`);
                            this.factor[load.oidPower] = 1;
                        }
                    }
                    const value = await this.getForeignStateAsync(load.oidPower);
                    if (value) {
                        this.values[load.oidPower] =
                            (typeof value.val === 'number' ? value.val : parseFloat(value.val as string)) *
                            (this.factor[load.oidPower] || 1);
                    }
                } else if (load.estimatedPower) {
                    this.values[load.oidPower] = parseFloat(load.estimatedPower as string);
                }
            } else if (load.enabled !== false) {
                this.log.warn(`Load ${load.name} has no oidOn defined, skipping`);
            }
        }
    };

    /**
     * Is called when adapter shuts down - callback has to be called under any circumstances!
     */
    private onUnload = (callback: () => void): void => {
        try {
            this.log.info('Stopping loadcontroller adapter');
            if (this.controlInterval) {
                this.clearInterval(this.controlInterval as any);
                this.controlInterval = null;
            }
        } catch {
            // ignore errors during unload
        }
        callback();
    };
}

if (require.main !== module) {
    // Export the constructor in compact mode
    module.exports = (options: Partial<AdapterOptions> | undefined) => new LoadController(options);
} else {
    // otherwise start the instance directly
    (() => new LoadController())();
}
