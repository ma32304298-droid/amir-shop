import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const source = await readFile('../src/pages/admin/packages.tsx', 'utf8');
assert.match(source, /price:\s*pkg\.price\s*\?\?\s*0/, 'Editing must use the saved MRU price directly.');
assert.match(source, /price:\s*formData\.price\s*,?/, 'Saving must persist the entered MRU amount directly.');
assert.match(source, /أدخل سعر الباقة بالأوقية الجديدة \(MRU\)/, 'Validation must explicitly require MRU.');
assert.match(source, /step="1"/, 'MRU price input must use whole-number increments.');
assert.doesNotMatch(source, /1\\s*USD\\s*=\\s*50\\s*MRU|formData\\.price\\s*\\*\\s*50|pkg\\.price\\s*\\/\\s*50|بالدولار/, 'No fixed USD conversion or dollar-priced admin field is allowed.');
console.log('MRU pricing invariant checks passed.');
