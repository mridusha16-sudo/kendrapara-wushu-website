import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const sourceRoots = ['client/src', 'server/src']
const checkedExtensions = new Set(['.js', '.jsx', '.css'])
const maximumLines = 400

async function findSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nestedFiles = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name)
      return entry.isDirectory() ? findSourceFiles(entryPath) : [entryPath]
    }),
  )

  return nestedFiles.flat()
}

function countLines(contents) {
  if (contents.length === 0) {
    return 0
  }

  const lines = contents.replace(/\r\n/g, '\n').split('\n')
  if (lines.at(-1) === '') {
    lines.pop()
  }
  return lines.length
}

const violations = []

for (const sourceRoot of sourceRoots) {
  const files = await findSourceFiles(path.join(projectRoot, sourceRoot))

  for (const file of files) {
    if (!checkedExtensions.has(path.extname(file))) {
      continue
    }

    const lines = countLines(await readFile(file, 'utf8'))
    if (lines > maximumLines) {
      violations.push(
        `${path.relative(projectRoot, file).replaceAll(path.sep, '/')} has ${lines} lines (limit: ${maximumLines})`,
      )
    }
  }
}

if (violations.length > 0) {
  console.error('Source files exceed the 400-line limit:')
  for (const violation of violations) {
    console.error(`- ${violation}`)
  }
  process.exitCode = 1
} else {
  console.log('All JavaScript and CSS source files are within 400 lines.')
}
