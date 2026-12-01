import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const path = new URL('../../../docs/automation/amir-shop-order-alerts.json', import.meta.url);
const workflow = JSON.parse(await readFile(path, 'utf8'));
assert.equal(workflow.active, false, 'n8n workflow template must remain inactive');
assert.ok(workflow.nodes.some((node) => node.type === 'n8n-nodes-base.webhook' && node.parameters.authentication === 'headerAuth'), 'webhook must require Header Auth');
assert.ok(workflow.nodes.some((node) => node.type === 'n8n-nodes-base.httpRequest' && node.parameters.url === 'https://api.resend.com/emails'), 'Resend API node is missing');
const codeNode = workflow.nodes.find((node) => node.type === 'n8n-nodes-base.code');
assert.ok(codeNode, 'workflow validation/render Code node is missing');
new Function(codeNode.parameters.jsCode);
assert.ok(workflow.nodes.every((node) => !JSON.stringify(node).includes('re_') && !JSON.stringify(node).includes('sk_')), 'workflow must not contain live API secrets');
console.log('n8n workflow JSON, inactive state, auth placeholders, and Code-node syntax are valid.');
