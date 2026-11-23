// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createTemplate, renderTemplate, templateVariables } from './templates';

function template(command: string) {
  return createTemplate({
    title: 'Run container',
    command,
    variables: [
      { name: 'PORT', label: 'Port', type: 'number', required: true },
      { name: 'NAME', label: 'Name', type: 'text', required: true },
      { name: 'MODE', label: 'Mode', type: 'select', allowedValues: ['dev', 'prod'] },
    ],
    tags: [],
  });
}

describe('templates', () => {
  it('finds placeholders in first-appearance order', () => {
    expect(templateVariables('docker run -p {{PORT}} --name {{NAME}} {{PORT}}')).toEqual([
      'PORT',
      'NAME',
    ]);
  });

  it('renders quoted values and reports validation errors', () => {
    const tpl = template('docker run -p {{PORT}} --name {{NAME}} {{MODE}} nginx');
    const result = renderTemplate(tpl, { PORT: '8080', NAME: 'my web', MODE: 'dev' });

    expect(result.command).toBe("docker run -p 8080 --name 'my web' dev nginx");
    expect(result.issues).toEqual([]);
  });

  it('never substitutes unquoted untrusted text', () => {
    const tpl = template('echo {{NAME}}');
    const result = renderTemplate(tpl, { PORT: '80', NAME: "a'; rm -rf /" });

    expect(result.command).toBe("echo 'a'\\''; rm -rf /'");
  });

  it('rejects invalid numbers, disallowed values and missing required variables', () => {
    const tpl = template('echo {{PORT}} {{MODE}} {{NAME}}');
    const result = renderTemplate(tpl, { PORT: 'abc', MODE: 'test', NAME: '' });

    expect(result.command).toBeNull();
    expect(result.issues.length).toBe(3);
  });
});
