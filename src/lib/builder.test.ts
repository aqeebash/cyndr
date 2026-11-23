// @vitest-environment node
import type { CommandArgument } from '../data/types';
import { describe, expect, it } from 'vitest';
import { builderBase, buildCommand, defaultBuilderValues } from './builder';

const args: CommandArgument[] = [
  { id: 'detach', label: 'Detached', kind: 'flag', token: '-d', valueType: 'boolean' },
  { id: 'name', label: 'Name', kind: 'flag', token: '--name', valueType: 'string' },
  { id: 'port', label: 'Port', kind: 'flag', token: '-p', valueType: 'string' },
  {
    id: 'restart',
    label: 'Restart',
    kind: 'flag',
    token: '--restart',
    valueType: 'enum',
    acceptedValues: ['no', 'always'],
  },
  { id: 'image', label: 'Image', kind: 'positional', valueType: 'string', required: true },
  {
    id: 'rm',
    label: 'Remove on exit',
    kind: 'flag',
    token: '--rm',
    valueType: 'boolean',
    conflicts: ['detach'],
  },
];

describe('command builder', () => {
  it('creates the expected docker run command from structured values', () => {
    const result = buildCommand('docker run', args, {
      ...defaultBuilderValues(args),
      detach: true,
      name: 'nginx-server',
      port: '8080:80',
      image: 'nginx',
    });

    expect(result.issues).toEqual([]);
    expect(result.command).toBe('docker run -d --name nginx-server -p 8080:80 nginx');
  });

  it('reports missing required arguments and enum violations', () => {
    const result = buildCommand('docker run', args, {
      ...defaultBuilderValues(args),
      restart: 'sometimes',
    });

    expect(result.issues.map((issue) => issue.id)).toContain('image');
    expect(result.issues.map((issue) => issue.id)).toContain('restart');
    expect(result.command).toBeNull();
  });

  it('detects conflicting flags', () => {
    const result = buildCommand('docker run', args, {
      ...defaultBuilderValues(args),
      detach: true,
      rm: true,
      image: 'nginx',
    });

    expect(result.issues.some((issue) => /conflicts with/.test(issue.message))).toBe(true);
  });

  it('derives a structured builder prefix without duplicating arguments', () => {
    expect(builderBase('psql -h <host> -p <port> -d <db>')).toBe('psql');
    expect(builderBase('git commit -m <message>')).toBe('git commit');
    expect(builderBase('docker run <image>')).toBe('docker run');
  });

  it('quotes positional values per shell', () => {
    const result = buildCommand('echo', args, {
      ...defaultBuilderValues(args),
      image: 'hello world',
    }, 'powershell');

    expect(result.command).toBe("echo 'hello world'");
  });
});
