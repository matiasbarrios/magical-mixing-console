// Requirements
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';


// Constants
const cachesFolder = 'caches';

const CACHE_MAX_AGE = 120 * 24 * 60 * 60 * 1000;


// Variables
let pruned = false;


// Internal
// The key carries the desk's name, which the operator chooses, so it is reduced to what
// every file system accepts before it becomes a file name.
const cacheFile = key => `${cachesFolder}/${String(key).replace(/[^A-Za-z0-9._-]/g, '_')}.json`;


const cachePrune = async () => {
    const { files } = await Filesystem.readdir({
        path: cachesFolder,
        directory: Directory.Data,
    });
    const oldest = Date.now() - CACHE_MAX_AGE;
    await Promise.all(files
        .filter(f => f.type === 'file' && f.name.endsWith('.json') && f.mtime < oldest)
        .map(f => Filesystem.deleteFile({
            path: `${cachesFolder}/${f.name}`,
            directory: Directory.Data,
        }).catch(() => {})));
};


// Exported
export const cacheLoad = async (key) => {
    try {
        const res = await Filesystem.readFile({
            path: cacheFile(key),
            directory: Directory.Data,
            encoding: Encoding.UTF8,
        });
        return JSON.parse(res.data);
    } catch {
        // No file yet is the usual case on a first connection, not an error.
        return null;
    }
};


export const cacheSave = async (key, values) => {
    await Filesystem.writeFile({
        path: cacheFile(key),
        data: JSON.stringify(values),
        directory: Directory.Data,
        encoding: Encoding.UTF8,
        recursive: true,
    });
    if (pruned) return;
    pruned = true;
    try {
        await cachePrune();
    } catch (error) {
        console.error(`Unable to prune the caches: ${error.message}`);
    }
};
