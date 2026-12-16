import appJson from '../../app.json';

test('app.json configura web single output e scheme assisteai', () => {
  expect(appJson.expo.scheme).toBe('assisteai');
  expect(appJson.expo.web.output).toBe('single');
});
