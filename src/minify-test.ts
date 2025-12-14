import { renderSync, renderAsync } from './index.js';

const testMinification = async () => {
    console.log('=== Testing HTML Minification ===\n');
    
    const template = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>{{ title }}</title>
            <style>
                body {
                    margin: 0;
                    padding: 20px;
                }
            </style>
        </head>
        <body>
            <!-- This is a comment -->
            <h1>{{ title }}</h1>
            
            {{ #if showItems }}
                <ul>
                {{ #each items }}
                    <li class="item">
                        {{ name }} - $`+'{{ price }}'+`
                    </li>
                {{ /each }}
                </ul>
            {{ /if }}
            
            <script type="text/javascript">
                console.log("Hello World");
            </script>
        </body>
        </html>
    `;
    
    const data = {
        title: 'Minification Test',
        showItems: true,
        items: [
            { name: 'Item 1', price: 10 },
            { name: 'Item 2', price: 20 }
        ]
    };
    
    console.log('🔧 Rendering without minification...');
    const start1 = performance.now();
    const normalResult = renderSync(template, data, { minify: false });
    const time1 = performance.now() - start1;
    
    console.log('🗜️  Rendering with minification...');
    const start2 = performance.now();
    const minifiedResult = await renderAsync(template, data, { minify: true });
    const time2 = performance.now() - start2;
    
    console.log('\\n📊 Comparison:');
    console.log(`   Normal size: ${normalResult.length} characters`);
    console.log(`   Minified size: ${minifiedResult.length} characters`);
    console.log(`   Reduction: ${((normalResult.length - minifiedResult.length) / normalResult.length * 100).toFixed(1)}%`);
    console.log(`   Normal time: ${time1.toFixed(2)}ms`);
    console.log(`   Minified time: ${time2.toFixed(2)}ms`);
    console.log(`   Time overhead: ${((time2 - time1) / time1 * 100).toFixed(1)}%`);
    
    console.log('\\n📄 Normal Output:');
    console.log('=' .repeat(50));
    console.log(normalResult);
    
    console.log('\\n🗜️  Minified Output:');
    console.log('=' .repeat(50));
    console.log(minifiedResult);
};

if (require.main === module) {
    testMinification().catch(console.error);
}

export { testMinification };