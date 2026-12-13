module.exports = {
  displayName: 'backend',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/backend',
  // AD-10: fuera del coverage quedan los tests, el bootstrap, el schema de
  // Mongoose y MongooseTaskRepository (los cubren los e2e tests).
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/testing/**',
    '!src/main.ts',
    '!src/tasks/infrastructure/task.schema.ts',
    '!src/tasks/infrastructure/mongoose-task.repository.ts',
  ],
  coverageReporters: ['text', 'html'],
  // AD-10: falla en 90% o menos. Jest falla solo por debajo del umbral.
  coverageThreshold: {
    global: {
      statements: 90.01,
      branches: 90.01,
      functions: 90.01,
      lines: 90.01,
    },
  },
};
