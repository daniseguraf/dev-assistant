import * as fs from 'fs/promises';
import * as path from 'path';

const PROJECT_ROOT = process.cwd();
const MAX_FILE_SIZE = 50_000;
const MAX_SEARCH_RESULTS = 20;
const CONTEXT_LINES = 2;

const resolveSecurePath = (targetPath: string): string | null => {
  const absolutePath = path.resolve(PROJECT_ROOT, targetPath);
  const projectWithSep = PROJECT_ROOT + path.sep;

  if (!absolutePath.startsWith(projectWithSep) && absolutePath !== PROJECT_ROOT) return null;

  return absolutePath;
};

const collectFiles = async (dirPath: string, extension?: string): Promise<string[]> => {
  const results: string[] = [];
  let entries;

  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch (error) {
    return results;
  }

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;

    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      const nestedFiles = await collectFiles(fullPath, extension);
      results.push(...nestedFiles);
    } else if (entry.isFile()) {
      if (!extension || entry.name.endsWith(extension)) {
        results.push(fullPath);
      }
    }
  }

  return results;
};

const executeListFiles = async (params: { path: string; extension?: string }): Promise<string> => {
  const securePath = resolveSecurePath(params.path);

  if (!securePath) {
    return `Error de seguridad: La ruta ${params.path} intenta acceder a un archivo o directorio fuera del proyecto`;
  }

  try {
    const stat = await fs.stat(securePath);

    if (!stat.isDirectory()) {
      return `Error: ${params.path} no es un directorio`;
    }
  } catch {
    return `Error: el directorio ${path} no existe`;
  }

  const files = await collectFiles(securePath, params.extension);

  if (files.length === 0) {
    const filterFiles = params.extension ? `con extensión ${params.extension}` : '';
    return `No se encontraron archivos ${filterFiles} en el directorio ${params.path}`;
  }

  const relativeFiles = files.map((file) => path.relative(PROJECT_ROOT, file));

  return relativeFiles.join('\n');
};

const executeReadFile = async (params: { file_path: string }): Promise<string> => {
  const securePath = resolveSecurePath(params.file_path);

  if (!securePath) {
    return `Error de seguridad: La ruta ${params.file_path} intenta acceder a un archivo o directorio fuera del proyecto`;
  }

  try {
    const stat = await fs.stat(securePath);

    if (stat.isDirectory()) {
      return `Error: ${params.file_path} es un directorio, no un archivo`;
    }

    if (stat.size > MAX_FILE_SIZE) {
      return `Error: el archivo es demasiado grande (${stat.size} bytes). Considera leer solo una parte del archivo o utilizar un archivo más pequeño`;
    }
    const content = await fs.readFile(securePath, 'utf8');

    if (content.length > MAX_FILE_SIZE) {
      return content.slice(0, MAX_FILE_SIZE) + '\\n\\n... [archivo truncado]';
    }

    return content;
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === 'ENOENT') {
      return `Error: el archivo ${params.file_path} no existe`;
    }

    return `Error: no se pudo leer el archivo ${params.file_path}: ${err.message}`;
  }
};

const executeSearchCode = async (params: {
  pattern: string;
  path?: string;
  file_extension?: string;
}): Promise<string> => {
  const searchPath = params.path ?? '.';
  const securePath = resolveSecurePath(searchPath);

  if (!securePath) {
    return `Error de seguridad: La ruta ${searchPath} intenta acceder a un archivo o directorio fuera del proyecto`;
  }

  const files = await collectFiles(securePath, params.file_extension);

  const results: string[] = [];
  let totalMatches = 0;

  for (const file of files) {
    if (totalMatches >= MAX_SEARCH_RESULTS) break;

    let content: string;

    try {
      content = await fs.readFile(file, 'utf8');
    } catch {
      continue;
    }

    const lines = content.split('\n');
    const relativePath = path.relative(PROJECT_ROOT, file);

    for (let i = 0; i < lines.length; i++) {
      if (totalMatches >= MAX_SEARCH_RESULTS) break;

      const line = lines[i] ?? '';

      if (!line.includes(params.pattern)) continue;

      totalMatches++;

      const contextBlock: string[] = [];
      const startLine = Math.max(0, i - CONTEXT_LINES);
      const endLine = Math.min(lines.length - 1, i + CONTEXT_LINES);

      for (let j = startLine; j <= endLine; j++) {
        const contextLine = lines[j] ?? '';
        const lineNumber = j + 1;
        const prefix = j === i ? '> ' : '  ';
        contextBlock.push(`${prefix} ${relativePath}: ${lineNumber}: ${contextLine}`);
      }

      results.push(contextBlock.join('\n'));
    }
  }

  if (results.length === 0) {
    return `No se encontraron coincidencias para el patrón "${params.pattern}" en el directorio ${searchPath}`;
  }

  const header =
    totalMatches >= MAX_SEARCH_RESULTS ? `Coincidencias: ${MAX_SEARCH_RESULTS}` : `Coincidencias: ${totalMatches}`;

  return `${header}\n${results.join('\n')}`;
};

export const executeTool = async (name: string, params: Record<string, unknown>): Promise<string> => {
  switch (name) {
    case 'list_files': {
      const p = params as { path?: unknown; extension?: unknown };

      if (typeof p.path !== 'string') {
        return 'Error: el parámetro path es requerido y debe ser una cadena de texto';
      }

      return executeListFiles({ path: p.path, extension: typeof p.extension === 'string' ? p.extension : undefined });
    }

    case 'read_file': {
      const p = params as { file_path?: unknown };

      if (typeof p.file_path !== 'string') {
        return 'Error: el parámetro file_path es requerido y debe ser una cadena de texto';
      }

      return executeReadFile({ file_path: p.file_path });
    }

    case 'search_code': {
      const p = params as { pattern?: unknown; path?: unknown; file_extension?: unknown };

      if (typeof p.pattern !== 'string') {
        return 'Error: el parámetro pattern debe ser una cadena de texto';
      }

      return executeSearchCode({
        pattern: p.pattern,
        path: typeof p.path === 'string' ? p.path : undefined,
        file_extension: typeof p.file_extension === 'string' ? p.file_extension : undefined,
      });
    }

    default:
      return `Error: la herramienta ${name} no es válida`;
  }
};
