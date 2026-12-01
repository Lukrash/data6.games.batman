import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const repositoryRoot = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const outputRoot = path.join(repositoryRoot, 'pro');
const files = ['index.html', 'styles.css'];
const directories = [
  'build',
  'Levels',
  'Assets',
  'Models',
  'Entities',
  'Hud',
  'Menus',
  'thirdParty',
];

async function assertExists(relativePath) {
  const absolutePath = path.join(repositoryRoot, relativePath);
  try {
    await stat(absolutePath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Required deployment source is missing: ${relativePath}`);
    }
    throw error;
  }
}

async function copyRelease() {
  for (const entry of [...files, ...directories]) {
    await assertExists(entry);
  }

  await rm(outputRoot, { recursive: true, force: true });
  await mkdir(outputRoot, { recursive: true });

  for (const file of files) {
    await cp(path.join(repositoryRoot, file), path.join(outputRoot, file));
  }

  for (const directory of directories) {
    await cp(
      path.join(repositoryRoot, directory),
      path.join(outputRoot, directory),
      { recursive: true },
    );
  }
}

function activeAssetKeys(key) {
  return key === 'src'
    || key === 'image'
    || key === 'path'
    || key === 'texture';
}

async function collectJsonFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...await collectJsonFiles(absolutePath));
    } else if (entry.name.toLowerCase().endsWith('.json')) {
      result.push(absolutePath);
    }
  }

  return result;
}

function collectActiveAssetReferences(value, baseDirectory, references) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectActiveAssetReferences(item, baseDirectory, references);
    }
    return;
  }
  if (!value || typeof value !== 'object') {
    return;
  }

  for (const [key, item] of Object.entries(value)) {
    if (activeAssetKeys(key) && typeof item === 'string') {
      if (/^(?:https?:|data:)/i.test(item)) {
        continue;
      }
      const referenceBase = baseDirectory;
      references.push(path.resolve(
        path.basename(path.dirname(baseDirectory)) === 'Entities'
          ? path.dirname(baseDirectory)
          : referenceBase,
        item,
      ));
    } else {
      collectActiveAssetReferences(item, baseDirectory, references);
    }
  }
}

async function validateJsonAssets() {
  const references = [];

  for (const directoryName of ['Entities', 'Hud', 'Menus']) {
    const directory = path.join(outputRoot, directoryName);
    for (const file of await collectJsonFiles(directory)) {
      const raw = await readFile(file, 'utf8');
      const document = JSON.parse(raw.replace(/^\uFEFF/, ''));
      const baseDirectory = directoryName === 'Entities'
        ? outputRoot
        : path.dirname(file);
      collectActiveAssetReferences(document, baseDirectory, references);
    }
  }

  await assertAllFilesExist(references, 'JSON asset');
  return references.length;
}

async function collectGltfFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...await collectGltfFiles(absolutePath));
    } else if (entry.name.toLowerCase().endsWith('.gltf')) {
      result.push(absolutePath);
    }
  }

  return result;
}

async function validateGltfBuffers() {
  const references = [];
  for (const file of await collectGltfFiles(path.join(outputRoot, 'Models'))) {
    const raw = await readFile(file, 'utf8');
    const document = JSON.parse(raw.replace(/^\uFEFF/, ''));
    for (const buffer of document.buffers || []) {
      if (!buffer.uri || /^data:/i.test(buffer.uri)) {
        continue;
      }
      references.push(path.resolve(path.dirname(file), buffer.uri));
    }
  }

  await assertAllFilesExist(references, 'GLTF buffer');
  return references.length;
}

async function assertAllFilesExist(paths, kind) {
  const missing = [];
  for (const absolutePath of paths) {
    try {
      const fileStat = await stat(absolutePath);
      if (!fileStat.isFile()) {
        missing.push(absolutePath);
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        missing.push(absolutePath);
      } else {
        throw error;
      }
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `${kind} references are missing:\n${missing
        .map(file => `- ${path.relative(outputRoot, file)}`)
        .join('\n')}`,
    );
  }
}

async function writeHostingConfiguration() {
  await writeFile(
    path.join(outputRoot, '.htaccess'),
    [
      'AddType text/javascript .js',
      'AddType application/json .json',
      'AddType model/gltf+json .gltf',
      'AddType application/octet-stream .bin',
      'AddType image/webp .webp',
      'AddType image/svg+xml .svg',
      'AddType font/ttf .ttf',
      '',
    ].join('\n'),
  );

  await writeFile(
    path.join(outputRoot, '_headers'),
    [
      '/*.js',
      '  Content-Type: text/javascript; charset=utf-8',
      '/*.json',
      '  Content-Type: application/json; charset=utf-8',
      '/*.gltf',
      '  Content-Type: model/gltf+json',
      '/*.bin',
      '  Content-Type: application/octet-stream',
      '/*.webp',
      '  Content-Type: image/webp',
      '/*.svg',
      '  Content-Type: image/svg+xml',
      '/*.ttf',
      '  Content-Type: font/ttf',
      '',
    ].join('\n'),
  );

  await writeFile(
    path.join(outputRoot, 'web.config'),
    [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<configuration>',
      '  <system.webServer>',
      '    <staticContent>',
      '      <remove fileExtension=".js" />',
      '      <mimeMap fileExtension=".js" mimeType="text/javascript" />',
      '      <remove fileExtension=".json" />',
      '      <mimeMap fileExtension=".json" mimeType="application/json" />',
      '      <remove fileExtension=".gltf" />',
      '      <mimeMap fileExtension=".gltf" mimeType="model/gltf+json" />',
      '      <remove fileExtension=".bin" />',
      '      <mimeMap fileExtension=".bin" mimeType="application/octet-stream" />',
      '      <remove fileExtension=".webp" />',
      '      <mimeMap fileExtension=".webp" mimeType="image/webp" />',
      '      <remove fileExtension=".svg" />',
      '      <mimeMap fileExtension=".svg" mimeType="image/svg+xml" />',
      '      <remove fileExtension=".ttf" />',
      '      <mimeMap fileExtension=".ttf" mimeType="font/ttf" />',
      '    </staticContent>',
      '  </system.webServer>',
      '</configuration>',
      '',
    ].join('\n'),
  );
}

await copyRelease();
await writeHostingConfiguration();
const jsonReferenceCount = await validateJsonAssets();
const gltfBufferCount = await validateGltfBuffers();

console.log(`Production release generated at: ${outputRoot}`);
console.log(`Validated ${jsonReferenceCount} JSON resource references.`);
console.log(`Validated ${gltfBufferCount} GLTF buffer references.`);
