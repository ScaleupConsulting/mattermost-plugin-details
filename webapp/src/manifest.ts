import plugin from '../../plugin.json';

/** The plugin's manifest, read from plugin.json so the id lives in one place. */
const manifest = plugin as {id: string; version: string};

export default manifest;
