// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createWorkflow, duplicateWorkflow, moveWorkflowStep, previewWorkflow } from './workflows';

const workflow = createWorkflow({
  name: 'Deploy image',
  description: 'Build, tag and push an image',
  pack: 'docker',
  steps: [
    { id: 's1', title: 'Build', command: 'docker build -t {{IMAGE}} .' },
    { id: 's2', title: 'Push', command: 'docker push {{IMAGE}}', dependsOn: ['s1'] },
  ],
  variables: [{ name: 'IMAGE', label: 'Image', type: 'text', required: true }],
  tags: ['docker'],
  notes: undefined,
  warnings: ['Pushing modifies a remote registry.'],
});

describe('workflows', () => {
  it('previews every step with quoted variables', () => {
    const preview = previewWorkflow(workflow, { IMAGE: 'my registry/app' });
    expect(preview.map((entry) => entry.command)).toEqual([
      "docker build -t 'my registry/app' .",
      "docker push 'my registry/app'",
    ]);
    expect(preview.every((entry) => entry.issues.length === 0)).toBe(true);
  });

  it('reports unresolved variables instead of emitting a broken command', () => {
    const preview = previewWorkflow(workflow, {});
    expect(preview[0]?.command).toBeNull();
    expect(preview[0]?.issues[0]).toMatch(/required/);
  });

  it('reorders and duplicates steps safely', () => {
    const moved = moveWorkflowStep(workflow, 0, 1);
    expect(moved.steps[0]?.id).toBe('s2');

    const copy = duplicateWorkflow(workflow);
    expect(copy.name).toMatch(/\(copy\)$/);
    expect(copy.steps).toHaveLength(2);
    expect(copy.steps[0]?.id).not.toBe(workflow.steps[0]?.id);
    expect(copy.steps[0]?.dependsOn).toEqual([]);
  });
});
