import * as assert from 'assert';
import { summarizeDiff } from '../../summarizer';

suite('Summarizer Test Suite', () => {
  test('Should return empty string for empty diff', () => {
    const result = summarizeDiff('', { style: 'conventional', maxLength: 50 });
    assert.strictEqual(result, '');
  });

  test('Should detect feat type for new file', () => {
    const diff = `diff --git a/src/newFeature.ts b/src/newFeature.ts
new file mode 100644
index 0000000..1234567
--- /dev/null
+++ b/src/newFeature.ts
@@ -0,0 +1,10 @@
+export function newFeature() {
+  console.log('new feature');
+}`;

    const result = summarizeDiff(diff, { style: 'conventional', maxLength: 50 });
    assert.ok(result.startsWith('feat:'));
  });

  test('Should detect fix type for bug fix', () => {
    const diff = `diff --git a/src/bugfix.ts b/src/bugfix.ts
index 1234567..abcdefg 100644
--- a/src/bugfix.ts
+++ b/src/bugfix.ts
@@ -1,3 +1,3 @@
 function calculate() {
-  return 1 + 1;
+  return 2 + 2;
 }`;

    const result = summarizeDiff(diff, { style: 'conventional', maxLength: 50 });
    assert.ok(result.includes('fix') || result.includes('refactor'));
  });

  test('Should use plain style when configured', () => {
    const diff = `diff --git a/src/feature.ts b/src/feature.ts
new file mode 100644
index 0000000..1234567
--- /dev/null
+++ b/src/feature.ts
@@ -0,0 +1,5 @@
+export function feature() {
+  console.log('feature');
+}`;

    const result = summarizeDiff(diff, { style: 'plain', maxLength: 50 });
    assert.ok(!result.includes('feat:'));
    assert.ok(result.startsWith('Add') || result.startsWith('Update'));
  });

  test('Should respect maxLength', () => {
    const diff = `diff --git a/src/veryLongFileName.ts b/src/veryLongFileName.ts
new file mode 100644
index 0000000..1234567
--- /dev/null
+++ b/src/veryLongFileName.ts
@@ -0,0 +1,5 @@
+export function veryLongFunctionNameThatIsQuiteDescriptive() {
+  console.log('feature');
+}`;

    const result = summarizeDiff(diff, { style: 'conventional', maxLength: 5 });
    const wordCount = result.split(/\s+/).length;
    assert.ok(wordCount <= 6);
  });

  test('Should handle deleted files', () => {
    const diff = `diff --git a/src/oldFile.ts b/src/oldFile.ts
deleted file mode 100644
index 1234567..0000000
--- a/src/oldFile.ts
+++ /dev/null
@@ -1,5 +0,0 @@
-export function oldFunction() {
-  console.log('old');
-}`;

    const result = summarizeDiff(diff, { style: 'conventional', maxLength: 50 });
    assert.ok(result.includes('refactor') || result.includes('remove'));
  });

  test('Should handle documentation changes', () => {
    const diff = `diff --git a/README.md b/README.md
index 1234567..abcdefg 100644
--- a/README.md
+++ b/README.md
@@ -1,2 +1,3 @@
 # Project
+New documentation line`;

    const result = summarizeDiff(diff, { style: 'conventional', maxLength: 50 });
    assert.ok(result.startsWith('docs:'));
  });
});
