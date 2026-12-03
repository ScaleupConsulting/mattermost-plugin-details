import type React from 'react';

import manifest from 'manifest';

import DetailsPost from './components/details_post';

import './components/details.css';

type PluginRegistry = {
    registerPostTypeComponent(type: string, component: React.ElementType): string;
};

export default class Plugin {
    /**
     * Registers the renderer for custom_details posts.
     * @param registry - the webapp plugin registry
     */
    public async initialize(registry: PluginRegistry) {
        registry.registerPostTypeComponent('custom_details', DetailsPost);
    }
}

declare global {
    interface Window {
        registerPlugin(pluginId: string, plugin: Plugin): void;
    }
}

window.registerPlugin(manifest.id, new Plugin());
