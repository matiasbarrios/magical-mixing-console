// Requirements
import {
    dataPath, exists, makeDir, readText, writeText, remove,
} from './files.js';


// Constants
const CACHE_MAX_AGE = 120 * 24 * 60 * 60 * 1000;


// Variables
let pruned = false;


// Internal
// The key carries the desk's name, which the operator chooses, so it is reduced to what
// every file system accepts before it becomes a file name.
const cacheFile = key => dataPath('caches', `${String(key).replace(/[^A-Za-z0-9._-]/g, '_')}.json`);


const cachePrune = async () => {
    const entries = await Array.fromAsync(await tjs.readDir(dataPath('caches')));
    const oldest = Date.now() - CACHE_MAX_AGE;
    await Promise.all(entries
        .filter(e => e.isFile && e.name.endsWith('.json'))
        .map(async (e) => {
            const file = dataPath('caches', e.name);
            const stat = await tjs.stat(file).catch(() => null);
            if (stat && stat.mtim.getTime() < oldest) await remove(file).catch(() => {});
        }));
};


// Exported
export const cacheLoad = async (key) => {
    const file = cacheFile(key);
    if (!await exists(file)) return null;
    try {
        return JSON.parse(await readText(file));
    } catch (error) {
        console.error(`Unable to read cache file: ${error.message}`);
        return null;
    }
};


export const cacheSave = async (key, values) => {
    await makeDir(dataPath('caches'));
    await writeText(cacheFile(key), JSON.stringify(values));
    if (pruned) return;
    pruned = true;
    try {
        await cachePrune();
    } catch (error) {
        console.error(`Unable to prune the caches: ${error.message}`);
    }
};
