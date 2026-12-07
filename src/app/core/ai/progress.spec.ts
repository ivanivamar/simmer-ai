import { readProgress } from './progress';

describe('readProgress', () => {
  it('no sabe nada al principio', () => {
    expect(readProgress('{"type":"rec')).toEqual({
      asking: false,
      title: null,
      ingredientCount: null,
      stepsDone: false,
    });
  });

  it('detecta una pregunta', () => {
    expect(readProgress('{"type":"question","question":{"text":"¿Para').asking).toBe(true);
  });

  it('lee el título en cuanto está completo, con comillas escapadas', () => {
    const partial = '{"type":"recipe","question":null,"recipe":{"title":"Pollo \\"exprés\\"","desc';
    expect(readProgress(partial).title).toBe('Pollo "exprés"');
    expect(
      readProgress('{"type":"recipe","question":null,"recipe":{"title":"Pol').title,
    ).toBeNull();
  });

  it('cuenta los ingredientes cuando empiezan los pasos y marca los pasos al llegar a los consejos', () => {
    const base =
      '{"type":"recipe","question":null,"recipe":{"title":"Curry","ingredients":[{"name":"Pollo"},{"name":"Arroz"}],"steps":[{"title":"Dora';
    expect(readProgress(base)).toMatchObject({
      title: 'Curry',
      ingredientCount: 2,
      stepsDone: false,
    });
    expect(readProgress(base + ' el pollo"}],"tips":[').stepsDone).toBe(true);
  });
});
