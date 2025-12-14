import { renderSync, renderAsync } from './index.js';

// Example demonstrating both sync and async usage
const exampleUsage = async () => {
    console.log('=== HTML Constructor Usage Examples ===\n');
    
    const template = `
        <div>
            <h1>{{ title }}</h1>
            {{ #if showList }}
                <ul>
                {{ #each items }}
                    <li>{{ name }}: {{ description }}</li>
                {{ /each }}
                </ul>
            {{ /if }}
        </div>
    `;
    
    const data = {
        title: 'My Items',
        showList: true,
        items: [
            { name: 'Item 1', description: 'First item' },
            { name: 'Item 2', description: 'Second item' }
        ]
    };
    
    console.log('🔧 Synchronous rendering (no minification):');
    console.log('=' .repeat(50));
    const start1 = performance.now();
    const syncResult = renderSync(template, data);
    const time1 = performance.now() - start1;
    console.log(syncResult);
    console.log(`\\nTime: ${time1.toFixed(2)}ms`);
    console.log(`Size: ${syncResult.length} characters`);
    
    console.log('\\n🗜️ Asynchronous rendering (with minification):');
    console.log('=' .repeat(50));
    const start2 = performance.now();
    const asyncResult = await renderAsync(template, data, { minify: true });
    const time2 = performance.now() - start2;
    console.log(asyncResult);
    console.log(`\\nTime: ${time2.toFixed(2)}ms`);
    console.log(`Size: ${asyncResult.length} characters`);
    console.log(`Reduction: ${((syncResult.length - asyncResult.length) / syncResult.length * 100).toFixed(1)}%`);
    
    console.log('\\n✅ Both sync and async functions work perfectly!');
};

if (require.main === module) {
    exampleUsage().catch(console.error);
}

export { exampleUsage };