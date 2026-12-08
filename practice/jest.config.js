module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: [
    'clusters/**/*.{js,ts,tsx}',
    '!**/node_modules/**',
    '!**/*.test.{js,cjs,ts,tsx}',
  ],
  coverageDirectory: 'coverage',
  projects: [
    {
      displayName: 'node',
      testMatch: [
        '<rootDir>/clusters/**/*.test.js',
        '<rootDir>/clusters/**/*.test.cjs',
        '<rootDir>/clusters/**/*.test.ts',
      ],
      testEnvironment: 'node',
      preset: 'ts-jest',
      transform: {
        '^.+\\.ts$': 'ts-jest',
      },
      moduleFileExtensions: ['ts', 'js', 'cjs', 'json'],
    },
    {
      displayName: 'jsdom',
      testMatch: ['<rootDir>/clusters/**/*.test.tsx'],
      testEnvironment: 'jsdom',
      preset: 'ts-jest',
      transform: {
        '^.+\\.tsx$': [
          'ts-jest',
          {
            tsconfig: {
              jsx: 'react',
              esModuleInterop: true,
            },
          },
        ],
      },
      moduleFileExtensions: ['tsx', 'ts', 'js', 'jsx', 'json'],
      setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
      moduleNameMapper: {
        '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
      },
    },
  ],
};
