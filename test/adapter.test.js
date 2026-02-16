'use strict';

const { tests } = require('@iobroker/testing');

// Run tests
tests.integrationMain(
    __dirname,
    [],
    (harness, test) => {
        test('Test admin UI', async function () {
            this.timeout(20_000);
            await harness.startAdapterAndWait();
            // check that the admin UI is reachable
            const { page, browser } = await harness.tools.getPage(harness, `?#tab-instances/config/system.adapter.${harness.adapterName}.0`);
            // wait for the admin UI to be rendered
            await page.waitForSelector('div[data-name="loadcontroller"]');
            await browser.close();
        });
    },
);
