import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css=fs.readFileSync(new URL('./style.css',import.meta.url),'utf8');
test('Sloth callout hierarchy preserves readable headings and regular-weight statuses',()=>{
    assert.match(css,/\.sloth_mb-sloth-advanced-group > summary \{[^}]*font-weight: 600;/);
    assert.match(css,/#sloth_mb-sloth-panel > \.sloth_mb-workspace-drawer:not\(\.sloth_mb-sloth-maintenance\) > summary \{\s*font-weight: 700;/);
    assert.match(css,/\.sloth_mb-sloth-drawer-status \{[^}]*font-weight: 400;/);
    assert.match(css,/\.sloth_mb-workshop-tools > h4 \{[^}]*font-weight: 700;/);
    assert.match(css,/\.sloth_mb-workshop-recall-book-name > strong \{ font-weight:600; \}/);
    assert.match(css,/\.sloth_mb-health-section > summary > span \{ font-weight:400; \}/);
    assert.match(css,/\.sloth_mb-workshop-more > summary \{[^}]*font-weight:400;/);
});
