import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
	collectCoverageFrom: [
		'<rootDir>/insights/**/*.{ts,tsx}',
		'<rootDir>/lib/**/*.{ts,tsx}',
		'<rootDir>/npm/**/*.{ts,tsx}',
		'<rootDir>/screenshots/**/*.{ts,tsx}',
		'<rootDir>/src/**/*.{ts,tsx}',
		'!<rootDir>/**/*.d.ts',
		'!<rootDir>/insights/client.ts',
		'!<rootDir>/lib/mongodb.ts',
		'!<rootDir>/screenshots/*',
		'!<rootDir>/src/components/github-skyline/*',
		'!<rootDir>/src/houdini/*',
		'!<rootDir>/src/pages/api/*',
		'!<rootDir>/src/scripts/*'
	],
	coverageReporters: ['lcov', 'html', 'cobertura'],
	coverageThreshold: {
		global: {
			branches: 60,
			functions: 70,
			lines: 70,
			statements: 70
		}
	},
	globals: {
		navigator: {},
		window: {}
	},
	moduleDirectories: ['node_modules', 'insights', 'lib', 'npm', 'screenshots', 'src', 'test-config', 'tests'],
	moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
	/* eslint-disable perfectionist/sort-objects */
	moduleNameMapper: {
		'\\.(css|scss)$': '<rootDir>/test-config/style-mock.ts',
		'\\.svg': '<rootDir>/test-config/svg.ts',
		'@components': '<rootDir>/src/components',
		'@data(.*)': '<rootDir>/src/data/$1',
		'@insights(.*)': '<rootDir>/insights/$1',
		'@lib(.*)': '<rootDir>/lib/$1',
		'@npm': '<rootDir>/npm',
		'@pages(.*)': '<rootDir>/src/pages/$1',
		'@public(.*)': '<rootDir>/public/$1',
		'@scripts(.*)': '<rootDir>/src/scripts/$1',
		'@src(.*)': '<rootDir>/src/$1',
		'@styles(.*)': '<rootDir>/src/styles/$1',
		'@svg(.*)': '<rootDir>/src/svg/$1',
		'@test-config(.*)': '<rootDir>/test-config/$1',
		'@tests(.*)': '<rootDir>/tests/$1',
		'^redis$': '<rootDir>/test-config/redis-mock.ts',
		'swiper/css': '<rootDir>/test-config/style-mock.ts'
	},
	/* eslint-enable perfectionist/sort-objects */
	preset: 'ts-jest',
	setupFiles: ['jest-canvas-mock', '<rootDir>/test-config/index.ts'],
	testPathIgnorePatterns: [],
	testRegex: String.raw`(/tests/.*|(\.|/)(test|spec))\.[jt]sx?$`,
	transform: {
		'^.+\\.tsx?$': [
			'ts-jest',
			{
				tsconfig: {
					jsx: 'react-jsx'
				}
			}
		]
	},
	verbose: false
};

export default config;
