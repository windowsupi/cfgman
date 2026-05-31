#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

class ConfigManager {
  constructor(configPath) {
    this.configPath = configPath;
    this.config = this.load();
  }

  load() {
    if (!existsSync(this.configPath)) {
      return this.getDefaults();
    }

    try {
      const content = readFileSync(this.configPath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      console.error('Failed to load config:', error.message);
      return this.getDefaults();
    }
  }

  save() {
    try {
      writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
      return true;
    } catch (error) {
      console.error('Failed to save config:', error.message);
      return false;
    }
  }

  get(key) {
    return key.split('.').reduce((obj, k) => obj?.[k], this.config);
  }

  set(key, value) {
    const keys = key.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((obj, k) => {
      if (!obj[k]) obj[k] = {};
      return obj[k];
    }, this.config);
    target[lastKey] = value;
    return this.save();
  }

  delete(key) {
    const keys = key.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((obj, k) => obj?.[k], this.config);
    if (target) {
      delete target[lastKey];
      return this.save();
    }
    return false;
  }

  getDefaults() {
    return {
      version: '1.0.0',
      settings: {
        theme: 'default',
        language: 'en'
      }
    };
  }

  reset() {
    this.config = this.getDefaults();
    return this.save();
  }

  list() {
    return this.config;
  }
}

function printHelp() {
  console.log(`
Config Manager CLI

Usage:
  cfgman get <key>              Get a config value
  cfgman set <key> <value>      Set a config value
  cfgman delete <key>           Delete a config key
  cfgman list                   List all config
  cfgman reset                  Reset to defaults
  cfgman help                   Show this help

Examples:
  cfgman get settings.theme
  cfgman set settings.theme dark
  cfgman delete settings.language
  cfgman list
`);
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const configPath = resolve(process.cwd(), '.config.json');
  const manager = new ConfigManager(configPath);

  switch (command) {
    case 'get': {
      const key = args[1];
      if (!key) {
        console.error('Error: key required');
        process.exit(1);
      }
      const value = manager.get(key);
      console.log(value !== undefined ? value : 'Key not found');
      break;
    }

    case 'set': {
      const key = args[1];
      const value = args[2];
      if (!key || value === undefined) {
        console.error('Error: key and value required');
        process.exit(1);
      }
      const success = manager.set(key, value);
      console.log(success ? 'Config updated' : 'Failed to update config');
      break;
    }

    case 'delete': {
      const key = args[1];
      if (!key) {
        console.error('Error: key required');
        process.exit(1);
      }
      const success = manager.delete(key);
      console.log(success ? 'Key deleted' : 'Failed to delete key');
      break;
    }

    case 'list': {
      console.log(JSON.stringify(manager.list(), null, 2));
      break;
    }

    case 'reset': {
      const success = manager.reset();
      console.log(success ? 'Config reset to defaults' : 'Failed to reset config');
      break;
    }

    case 'help':
    default:
      printHelp();
      break;
  }
}

main();
