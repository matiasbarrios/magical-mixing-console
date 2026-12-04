// Exported
// Presets and the setup wizard name a sidechain source by this text. It has to stay what
// presets already saved hold: 'Self', 'Channel 1', 'Secondary 1'.
export const sidechainSourceName = (option) => {
    if (!option) return undefined;
    if (option.name) return option.name;
    if (!option.type || option.number === undefined) return undefined;
    return `${option.type.charAt(0).toUpperCase()}${option.type.slice(1)} ${option.number}`;
};


export const sidechainSourceFind = (options, name) => (
    options.find(o => sidechainSourceName(o) === name)
);
