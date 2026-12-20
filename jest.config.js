module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: [
    '[/\\\\]node_modules[/\\\\]',
    '[/\\\\]supabase[/\\\\]functions[/\\\\]',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
