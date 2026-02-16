export interface Load {
    name: string;
    // If true, the load will be monitored and controlled by the adapter. If false, the load will be ignored by the adapter.
    enabled?: boolean;
    // Object ID of the state which holds the current on/off state of the load. This is used for monitoring the load and for controlling it if controllable is true. If oidPower is defined, the adapter will try to control the load by switching it on/off based on the current load and the maxLoad config.
    oidOn: string;
    // Object ID of the state which holds the current power consumption of the load. This is used for monitoring the load and for controlling it if controllable is true. If oidOn is defined, the adapter will try to control the load by switching it on/off based on the current load and the maxLoad config.
    oidPower: string;
    // If oidPower is not defined, the adapter will try to estimate the power consumption
    estimatedPower: number | string;
    // If true, the adapter will try to control the load by switching it on/off based on the current load and the maxLoad config. If false, the adapter will only monitor the load and not switch it on/off.
    controllable: boolean;
}

export interface LoadControllerAdapterConfig {
    maxLoad: number | string;
    loads: Load[];
}
