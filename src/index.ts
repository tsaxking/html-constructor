import parse, { HTMLElement } from 'node-html-parser';
import * as fs from 'fs';
import '@total-typescript/ts-reset';
import path from 'path';
import { minify } from 'html-minifier-terser';

/**
 * Data structure for template variables and nested objects.
 * Supports primitive values, arrays, and nested objects for complex templating.
 * 
 * @example
 * ```typescript
 * const data: Constructor = {
 *     title: 'My App',
 *     user: { name: 'John', age: 30 },
 *     items: [{ name: 'Item 1' }, { name: 'Item 2' }]
 * };
 * ```
 */
export type Constructor = {
    [key: string]: string | number | boolean | undefined | Constructor[] | Constructor;
}

/**
 * Configuration options for the rendering process.
 * 
 * @property {string} [root] - Root directory path for resolving file includes with {{ #render }} directive
 * @property {boolean} [minify] - Enable HTML minification (only works with renderAsync)
 * 
 * @example
 * ```typescript
 * const config: RenderConfig = {
 *     root: './templates',
 *     minify: true
 * };
 * ```
 */
export type RenderConfig = {
    root?: string; // root path for file loading
    minify?: boolean;
}

// Process just template directives (for use in recursive calls)
const processTemplate = (html: string, cstr: Constructor, config?: RenderConfig): string => {
    html = processEach(html, cstr, config);    // Process loops
    html = processIf(html, cstr, config);      // Process conditionals 
    html = processVariables(html, cstr);       // Process variables
    return html;
};

// Process {{ #each array }} content {{ /each }} blocks with proper nesting support
const processEach = (html: string, cstr: Constructor, config?: RenderConfig): string => {
    let result = html;
    let found = true;
    
    // Keep processing until no more {{ #each }} blocks are found
    while (found) {
        found = false;
        
        // Find the first {{ #each }} that doesn't contain another {{ #each }}
        let startPos = 0;
        let match;
        
        while ((match = result.substring(startPos).match(/{{\s*#each\s+([a-zA-Z0-9_.]+)\s*}}/)) !== null) {
            const fullStartPos = startPos + match.index!;
            const arrayKey = match[1];
            const openTag = match[0];
            
            // Find the matching {{ /each }} by counting nesting levels
            let depth = 1;
            let contentStart = fullStartPos + openTag.length;
            let pos = contentStart;
            let endMatch;
            
            while (depth > 0 && pos < result.length) {
                // Look for the next {{ #each }} or {{ /each }}
                const nextEach = result.substring(pos).match(/{{\s*#each\s+[a-zA-Z0-9_.]+\s*}}/);
                const nextEndEach = result.substring(pos).match(/{{\s*\/each\s*}}/);
                
                let nextEachPos = nextEach ? pos + nextEach.index! : Infinity;
                let nextEndEachPos = nextEndEach ? pos + nextEndEach.index! : Infinity;
                
                if (nextEachPos < nextEndEachPos) {
                    // Found opening tag first
                    depth++;
                    pos = nextEachPos + nextEach![0].length;
                } else if (nextEndEachPos < Infinity) {
                    // Found closing tag first
                    depth--;
                    pos = nextEndEachPos;
                    if (depth === 0) {
                        endMatch = nextEndEach!;
                        break;
                    }
                    pos += nextEndEach![0].length;
                } else {
                    // No more matches found
                    break;
                }
            }
            
            if (depth === 0 && endMatch) {
                // Found matching pair, process this loop
                const content = result.substring(contentStart, pos);
                const fullMatch = result.substring(fullStartPos, pos + endMatch[0].length);
                
                // Process the array
                const arrayPath = arrayKey.split('.');
                let arrayValue: any = cstr;
                
                for (const key of arrayPath) {
                    if (arrayValue && typeof arrayValue === 'object' && !Array.isArray(arrayValue)) {
                        arrayValue = arrayValue[key];
                    } else {
                        break;
                    }
                }
                
                let replacement = '';
                if (Array.isArray(arrayValue)) {
                    replacement = arrayValue.map((item, index) => {
                        const itemContext = {
                            ...cstr,
                            ...(typeof item === 'object' && !Array.isArray(item) ? item : { item }),
                            $index: index,
                            $first: index === 0,
                            $last: index === arrayValue.length - 1,
                        };
                        
                        return processTemplate(content, itemContext, config);
                    }).join('');
                } else {
                    console.warn(`{{ #each ${arrayKey} }} - ${arrayKey} is not an array`);
                }
                
                result = result.substring(0, fullStartPos) + replacement + result.substring(fullStartPos + fullMatch.length);
                found = true;
                break; // Start over from the beginning
            } else {
                // Move to next potential match
                startPos = fullStartPos + openTag.length;
            }
        }
    }
    
    return result;
};

// Process {{ #if condition }} content {{ /if }} blocks with proper nesting support
const processIf = (html: string, cstr: Constructor, config?: RenderConfig): string => {
    let result = html;
    let found = true;
    
    // Keep processing until no more {{ #if }} blocks are found
    while (found) {
        found = false;
        
        let startPos = 0;
        let match;
        
        while ((match = result.substring(startPos).match(/{{\s*#if\s+([^}]+)\s*}}/)) !== null) {
            const fullStartPos = startPos + match.index!;
            const condition = match[1];
            const openTag = match[0];
            
            // Find the matching {{ /if }} by counting nesting levels
            let depth = 1;
            let contentStart = fullStartPos + openTag.length;
            let pos = contentStart;
            let endMatch;
            let elseMatch;
            let elsePos = -1;
            
            while (depth > 0 && pos < result.length) {
                // Look for {{ #if }}, {{ else }}, or {{ /if }}
                const nextIf = result.substring(pos).match(/{{\s*#if\s+[^}]+\s*}}/);
                const nextElse = result.substring(pos).match(/{{\s*else\s*}}/);
                const nextEndIf = result.substring(pos).match(/{{\s*\/if\s*}}/);
                
                let nextIfPos = nextIf ? pos + nextIf.index! : Infinity;
                let nextElsePos = nextElse && depth === 1 ? pos + nextElse.index! : Infinity; // Only top-level else
                let nextEndIfPos = nextEndIf ? pos + nextEndIf.index! : Infinity;
                
                // Find the earliest match
                const earliest = Math.min(nextIfPos, nextElsePos, nextEndIfPos);
                
                if (earliest === nextIfPos) {
                    // Found opening if tag
                    depth++;
                    pos = nextIfPos + nextIf![0].length;
                } else if (earliest === nextElsePos && elsePos === -1) {
                    // Found else tag at top level (only capture first one)
                    elseMatch = nextElse!;
                    elsePos = pos + nextElse!.index!;
                    pos = elsePos + nextElse![0].length;
                } else if (earliest === nextEndIfPos) {
                    // Found closing if tag
                    depth--;
                    pos = nextEndIfPos;
                    if (depth === 0) {
                        endMatch = nextEndIf!;
                        break;
                    }
                    pos += nextEndIf![0].length;
                } else {
                    // No more matches found
                    break;
                }
            }
            
            if (depth === 0 && endMatch) {
                // Found matching pair, process this conditional
                let ifContent = '';
                let elseContent = '';
                
                if (elsePos !== -1) {
                    ifContent = result.substring(contentStart, elsePos);
                    elseContent = result.substring(elsePos + elseMatch![0].length, pos);
                } else {
                    ifContent = result.substring(contentStart, pos);
                }
                
                const fullMatch = result.substring(fullStartPos, pos + endMatch[0].length);
                
                // Evaluate condition and process content
                let replacement = '';
                try {
                    const conditionResult = evaluateCondition(condition.trim(), cstr);
                    
                    if (conditionResult) {
                        replacement = processTemplate(ifContent, cstr, config);
                    } else if (elseContent) {
                        replacement = processTemplate(elseContent, cstr, config);
                    }
                } catch (e) {
                    console.warn(`Error processing if condition "${condition}": ${e}`);
                    if (elseContent) {
                        replacement = processTemplate(elseContent, cstr, config);
                    }
                }
                
                result = result.substring(0, fullStartPos) + replacement + result.substring(fullStartPos + fullMatch.length);
                found = true;
                break; // Start over from the beginning
            } else {
                // Move to next potential match
                startPos = fullStartPos + openTag.length;
            }
        }
    }
    
    return result;
};

// Process {{ #render filepath }} includes
const processRender = (html: string, cstr: Constructor, config?: RenderConfig): string => {
    const renderRegex = /{{\s*#render\s+([^\s}]+)(?:\s+([^}]+))?\s*}}/g;
    
    return html.replace(renderRegex, (match, filepath, contextKey) => {
        if (!config?.root) {
            console.warn('Root path is not set. Cannot render file. Set the root path in render(html, cstr, { root: "path" })');
            return '';
        }
        
        try {
            // Get the file content
            const fullPath = path.join(config.root, filepath);
            let fileContent: string;
            
            if (cache && cache.has(fullPath)) {
                const cached = cache.get(fullPath)!;
                cached.date = Date.now();
                fileContent = cached.content;
            } else {
                fileContent = fs.readFileSync(fullPath, 'utf-8');
                cache?.set(fullPath, {
                    date: Date.now(),
                    content: fileContent,
                });
            }
            
            // Determine context for rendering
            let renderContext = cstr;
            if (contextKey) {
                const contextValue = cstr[contextKey.trim()];
                if (typeof contextValue === 'object' && !Array.isArray(contextValue)) {
                    renderContext = { ...cstr, ...contextValue };
                } else {
                    console.warn(`Context key "${contextKey}" is not a valid object`);
                }
            }
            
            return render(fileContent, renderContext, config);
        } catch (err) {
            console.warn(`Failed to render file "${filepath}": ${err}`);
            return '';
        }
    });
};

// Evaluate conditions safely
const evaluateCondition = (condition: string, cstr: Constructor): boolean => {
    // Simple path resolution for dot notation
    if (condition.includes('.')) {
        const path = condition.split('.');
        let value: any = cstr;
        for (const key of path) {
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                value = value[key];
            } else {
                return false;
            }
        }
        return Boolean(value);
    }
    
    // Simple variable lookup
    return Boolean(cstr[condition]);
};

// Process {{ variable }} replacements
const processVariables = (html: string, cstr: Constructor): string => {
    const regex = /{{\s*([a-zA-Z0-9_.$]+)\s*}}/g;
    
    return html.replace(regex, (match: string, key: string) => {
        // Handle dot notation
        if (key.includes('.')) {
            const path = key.split('.');
            let value: any = cstr;
            for (const pathKey of path) {
                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    value = value[pathKey];
                } else {
                    console.warn(`Key path "${key}" is undefined`);
                    return match;
                }
            }
            return value !== undefined ? String(value) : match;
        }
        
        // Simple key lookup
        const val = cstr[key];
        if (val === undefined) {
            console.warn(`Key ${key} is undefined`);
            return match;
        }
        return String(val);
    });
};

// Handle script tags for evaluation
const evaluate = (html: HTMLElement, id: string, cstr: Constructor): HTMLElement => {
    let { innerHTML } = html;

    const notAllowed = [
        'html', 'id', 'cstr', 'this', 'innerHTML', 'val', 'require'
    ];

    for (const key of notAllowed) {
        if (innerHTML.includes(key)) {
            console.error(`Key ${key} is not allowed in script ${id}`);
            return html;
        }
    }

    let val: string;
    try {
        // Filter out keys that start with $ and other special characters to avoid issues
        const validKeys = Object.keys(cstr).filter(key => 
            /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)
        );
        
        val = eval(`
            (function(c) {
                const { ${validKeys.join(',')} } = c;
                ${innerHTML}
            })(cstr);
        `);
        if (typeof val !== 'string') throw new Error('Script must return a string');
    } catch (e) {
        console.warn(`Error evaluating script ${id}: ${e}`);
        val = '';
    }
    return parse(val);
};

/**
 * Main template rendering function (synchronous, internal use).
 * Processes Svelte-like template syntax including variables, loops, conditionals, and includes.
 * 
 * @param {string} html - HTML template string or file path ending with '.html'
 * @param {Constructor} cstr - Data object containing variables for template interpolation
 * @param {RenderConfig} [config] - Optional configuration for rendering behavior
 * @returns {string} Processed HTML string
 * 
 * @example
 * ```typescript
 * const html = '<h1>{{ title }}</h1>';
 * const data = { title: 'Hello World' };
 * const result = render(html, data);
 * // Returns: '<h1>Hello World</h1>'
 * ```
 */
export const render = (html: string, cstr: Constructor, config?: RenderConfig) => {
    // Load file if it's a file path
    if (html.endsWith('.html')) {
        const filePath = config?.root ? path.join(config.root, html) : html;
        if (fs.existsSync(filePath)) {
            html = fs.readFileSync(filePath).toString();
        }
    }

    // Process template syntax in order - loops and conditionals need to be processed before variables
    html = processRender(html, cstr, config);  // Process includes first
    html = processEach(html, cstr, config);    // Process loops (this handles nested loops via recursion)
    html = processIf(html, cstr, config);      // Process conditionals 
    html = processVariables(html, cstr);       // Process variable replacements last
    
    // Only process script tags via DOM manipulation
    const root = parse(html);
    const scripts = root.querySelectorAll('script[cstr]');
    
    for (const script of scripts) {
        const obj = cstr[script.id];
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
            const replacement = evaluate(script, script.id, obj as Constructor);
            script.replaceWith(replacement);
        } else {
            console.warn(`Script ${script.id} is not defined or not a valid object, it has been removed.`);
            script.remove();
        }
    }

    return root.outerHTML;
};

/**
 * Synchronous template rendering function.
 * Processes Svelte-like template syntax but excludes minification to keep it synchronous.
 * Similar to Node.js fs.readFileSync() - blocks execution until complete.
 * 
 * @param {string} html - HTML template string or file path ending with '.html'
 * @param {Constructor} [cstr={}] - Data object containing variables for template interpolation
 * @param {RenderConfig} [config] - Optional configuration (minify option is ignored)
 * @returns {string} Processed HTML string
 * 
 * @example
 * ```typescript
 * const template = `
 *   <h1>{{ title }}</h1>
 *   {{ #if showList }}
 *     <ul>
 *     {{ #each items }}
 *       <li>{{ name }}</li>
 *     {{ /each }}
 *     </ul>
 *   {{ /if }}
 * `;
 * 
 * const data = {
 *   title: 'My Items',
 *   showList: true,
 *   items: [{ name: 'Item 1' }, { name: 'Item 2' }]
 * };
 * 
 * const result = renderSync(template, data);
 * ```
 */
export const renderSync = (html: string, cstr: Constructor = {}, config?: RenderConfig): string => {
    // For sync version, we ignore minify option to keep it synchronous
    const syncConfig = { ...config, minify: false };
    return render(html, cstr, syncConfig);
};

/**
 * Asynchronous template rendering function with HTML minification support.
 * Processes Svelte-like template syntax and optionally minifies the output.
 * Similar to Node.js fs.readFile() - returns a Promise for non-blocking operation.
 * 
 * @param {string} html - HTML template string or file path ending with '.html'
 * @param {Constructor} [cstr={}] - Data object containing variables for template interpolation
 * @param {RenderConfig} [config] - Optional configuration including minification
 * @returns {Promise<string>} Promise resolving to processed HTML string
 * 
 * @example
 * ```typescript
 * const template = '<h1>{{ title }}</h1><p>{{ description }}</p>';
 * const data = { title: 'Hello', description: 'World' };
 * 
 * // Without minification
 * const result1 = await renderAsync(template, data);
 * 
 * // With minification
 * const result2 = await renderAsync(template, data, { minify: true });
 * ```
 */
export const renderAsync = async (html: string, cstr: Constructor = {}, config?: RenderConfig): Promise<string> => {
    let result = render(html, cstr, { ...config, minify: false });
    
    // Apply minification if requested
    if (config?.minify) {
        try {
            result = await minify(result, {
                collapseWhitespace: true,
                removeComments: true,
                removeRedundantAttributes: true,
                removeScriptTypeAttributes: true,
                removeStyleLinkTypeAttributes: true,
                minifyCSS: true,
                minifyJS: true,
                useShortDoctype: true,
                removeEmptyAttributes: true,
                removeOptionalTags: false, // Keep for compatibility
                caseSensitive: false,
                decodeEntities: true
            }) as string;
        } catch (error) {
            console.warn('HTML minification failed:', error);
            // Return non-minified result if minification fails
        }
    }

    return result;
};

let cache: Map<string, { date: number; content: string }> | undefined = undefined;

/**
 * Sets up an internal cache system for template rendering with automatic cleanup.
 * Caches rendered templates to improve performance on repeated renders.
 * 
 * @param {number} timer - Cache cleanup interval in milliseconds
 * 
 * @example
 * ```typescript
 * // Setup cache with 5 minute cleanup interval
 * setupCache(5 * 60 * 1000);
 * ```
 */
export const setupCache = (timer: number) => {
    cache = new Map<string, { date: number; content: string }>();
    setInterval(() => {
        if (!cache) return;
        const now = Date.now();
        for (const [key, value] of cache.entries()) {
            if (now - value.date > timer) {
                cache.delete(key);
            }
        }
    }, timer);
};
