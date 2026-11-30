import {defineConfig} from 'vitest/config'
import {testEnv} from './test.env.mts'

export default defineConfig({
    test: {
        environment: 'node',
        include: [
            'tests/unit/**/*.test.ts',
            'tests/integration/**/*.test.ts'
        ],
        env: testEnv,

        fileParallelism: false,

        testTimeout: 15_000,
        hookTimeout: 15_000
    }
})