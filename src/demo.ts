import { renderSync, renderAsync } from './index.js';
import * as path from 'path';

const runSvelteDemo = () => {
    console.log('=== Running Svelte-style Demo ===\n');
    
    const data = {
        title: 'My Awesome App',
        siteName: 'SvelteHTML Constructor',
        user: {
            name: 'Alice Johnson',
            isLoggedIn: true,
            isAdmin: true
        },
        items: [
            { name: 'Gaming Laptop', price: 1299 },
            { name: 'Wireless Mouse', price: 45 },
            { name: 'Mechanical Keyboard', price: 89 },
            { name: 'USB-C Hub', price: 67 }
        ],
        categories: [
            {
                name: 'Electronics',
                products: [
                    { name: 'Smartphone', price: 699 },
                    { name: 'Tablet', price: 399 },
                    { name: 'Smartwatch', price: 299 }
                ]
            },
            {
                name: 'Books',
                products: [
                    { name: 'JavaScript: The Good Parts', price: 29 },
                    { name: 'Clean Code', price: 35 },
                    { name: 'Design Patterns', price: 42 }
                ]
            },
            {
                name: 'Home & Garden',
                products: [
                    { name: 'Plant Pot', price: 15 },
                    { name: 'Watering Can', price: 22 }
                ]
            }
        ],
        footerData: {
            year: 2024,
            company: 'My Awesome Company',
            links: [
                { text: 'Home', url: '/' },
                { text: 'About Us', url: '/about' },
                { text: 'Products', url: '/products' },
                { text: 'Contact', url: '/contact' },
                { text: 'Support', url: '/support' }
            ]
        },
        dateScript: {} // Empty object for script context
    };
    
    const template = 'svelte-demo.html';
    const config = { root: path.join(__dirname, '../../src/html') };
    
    try {
        const start = performance.now();
        // console.log('📄 Template file: src/html/svelte-demo.html');
        // console.log('🔧 Rendering with comprehensive test data...\n');
        
        // Debug the file path
        // const filePath = path.join(config.root, template);
        // console.log('🔍 Looking for file at:', filePath);
        // console.log('🔍 File exists:', require('fs').existsSync(filePath));
        
        const result = renderSync(template, data, config);
        
        // console.log('✅ Rendered HTML Output:');
        // console.log('=' .repeat(80));
        // console.log(result);
        // console.log('=' .repeat(80));
        
        // Show some statistics
        // const lines = result.split('\n').length;
        // const chars = result.length;
        // const hasConditionals = result.includes('Admin privileges') && !result.includes('Please Log In');
        // const hasLoops = result.includes('Gaming Laptop') && result.includes('Smartphone');
        // const hasNestedLoops = result.includes('Electronics') && result.includes('JavaScript: The Good Parts');
        
        // console.log('\n📊 Statistics:');
        // console.log(`   Lines: ${lines}`);
        // console.log(`   Characters: ${chars}`);
        // console.log(`   Conditionals working: ${hasConditionals ? '✅' : '❌'}`);
        // console.log(`   Loops working: ${hasLoops ? '✅' : '❌'}`);
        // console.log(`   Nested loops working: ${hasNestedLoops ? '✅' : '❌'}`);
        // console.log(`   File includes working: ${result.includes('My Awesome Company') ? '✅' : '❌'}`);
        console.log('Performance:', (performance.now() - start), 'ms');
        
    } catch (error) {
        console.error('❌ Error rendering template:', error);
        if (error instanceof Error) {
            console.error('Stack trace:', error.stack);
        }
    }
};

// Test with different user states
const runDifferentUserStates = () => {
    // console.log('\n\n=== Testing Different User States ===\n');
    
    const states = [
        {
            name: 'Logged Out User',
            user: { name: 'Guest', isLoggedIn: false, isAdmin: false }
        },
        {
            name: 'Regular User',
            user: { name: 'Bob Smith', isLoggedIn: true, isAdmin: false }
        },
        {
            name: 'Admin User',
            user: { name: 'Admin Sarah', isLoggedIn: true, isAdmin: true }
        }
    ];
    
    states.forEach((state, index) => {
        // console.log(`${index + 1}. ${state.name}:`);
        
        const testData = {
            title: 'User State Test',
            siteName: 'Test Site',
            user: state.user,
            items: [{ name: 'Test Item', price: 100 }],
            categories: [],
            footerData: { year: 2024, company: 'Test Co', links: [] },
            dateScript: {}
        };
        
        const simpleTemplate = `
            <div>
                <h1>Welcome {{ user.name }}!</h1>
                {{ #if user.isLoggedIn }}
                    <p>Status: Logged In</p>
                    {{ #if user.isAdmin }}
                        <p>Role: Administrator</p>
                    {{ else }}
                        <p>Role: Regular User</p>
                    {{ /if }}
                {{ else }}
                    <p>Status: Please log in</p>
                {{ /if }}
            </div>
        `;
        
        const result = renderSync(simpleTemplate, testData);
        // console.log(result.trim());
        // console.log('');
    });
};

if (require.main === module) {
    runSvelteDemo();
    // runDifferentUserStates();
}

export { runSvelteDemo, runDifferentUserStates };