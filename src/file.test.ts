import { test, expect, describe } from 'vitest';
import { renderSync } from './index.js';
import * as path from 'path';

describe('HTML Constructor Svelte-style Syntax', () => {
    test('should render simple template with conditionals and loops', () => {
        const simpleTemplate = `
            <div>
                <h1>{{ title }}</h1>
                {{ #if showUsers }}
                    <ul>
                    {{ #each users }}
                        <li>{{ name }} ({{ age }} years old)</li>
                    {{ /each }}
                    </ul>
                {{ else }}
                    <p>No users to display</p>
                {{ /if }}
            </div>
        `;
        
        const data = {
            title: 'User List',
            showUsers: true,
            users: [
                { name: 'John', age: 30 },
                { name: 'Jane', age: 25 },
                { name: 'Bob', age: 35 }
            ]
        };
        
        const result = renderSync(simpleTemplate, data);
        
        expect(result).toContain('<h1>User List</h1>');
        expect(result).toContain('<li>John (30 years old)</li>');
        expect(result).toContain('<li>Jane (25 years old)</li>');
        expect(result).toContain('<li>Bob (35 years old)</li>');
        expect(result).not.toContain('No users to display');
    });

    test('should render else condition when condition is false', () => {
        const template = `
            {{ #if showMessage }}
                <p>{{ message }}</p>
            {{ else }}
                <p>No message</p>
            {{ /if }}
        `;
        
        const data = {
            showMessage: false,
            message: 'Hello'
        };
        
        const result = renderSync(template, data);
        
        expect(result).toContain('<p>No message</p>');
        expect(result).not.toContain('<p>Hello</p>');
    });

    test('should handle nested loops', () => {
        const template = `
            {{ #each categories }}
                <div class="category">
                    <h3>{{ name }}</h3>
                    {{ #each products }}
                        <div class="product">{{ name }} - $ {{ price }}</div>
                    {{ /each }}
                </div>
            {{ /each }}
        `;
        
        const data = {
            categories: [
                {
                    name: 'Electronics',
                    products: [
                        { name: 'Phone', price: 599 },
                        { name: 'Tablet', price: 299 }
                    ]
                },
                {
                    name: 'Books',
                    products: [
                        { name: 'JavaScript Guide', price: 39 }
                    ]
                }
            ]
        };
        
        const result = renderSync(template, data);
        console.log('Nested loops result:', result);
        
        expect(result).toContain('<h3>Electronics</h3>');
        expect(result).toContain('<h3>Books</h3>');
        expect(result).toContain('Phone - $ 599');
        expect(result).toContain('JavaScript Guide - $ 39');
    });

    test('should handle dot notation in variables', () => {
        const template = `
            <p>{{ user.name }}</p>
            <p>{{ user.profile.age }}</p>
        `;
        
        const data = {
            user: {
                name: 'Alice',
                profile: {
                    age: 25
                }
            }
        };
        
        const result = renderSync(template, data);
        
        expect(result).toContain('<p>Alice</p>');
        expect(result).toContain('<p>25</p>');
    });

    test('should handle loop context variables', () => {
        const template = `
            {{ #each items }}
                <div>{{ $index }}: {{ name }}{{ #if $first }} (first){{ /if }}{{ #if $last }} (last){{ /if }}</div>
            {{ /each }}
        `;
        
        const data = {
            items: [
                { name: 'First' },
                { name: 'Middle' },
                { name: 'Last' }
            ]
        };
        
        const result = renderSync(template, data);

        console.log(result);
        
        expect(result).toContain('0: First (first)');
        expect(result).toContain('1: Middle');
        expect(result).toContain('2: Last (last)');
    });

    test('should handle empty arrays gracefully', () => {
        const template = `
            {{ #each items }}
                <div>{{ name }}</div>
            {{ /each }}
            <p>Done</p>
        `;
        
        const data = {
            items: []
        };
        
        const result = renderSync(template, data);
        
        expect(result).toContain('<p>Done</p>');
        expect(result).not.toContain('<div>');
    });

    test('should handle undefined variables gracefully', () => {
        const template = `
            <p>{{ undefinedVar }}</p>
            <p>{{ defined }}</p>
        `;
        
        const data = {
            defined: 'exists'
        };
        
        const result = renderSync(template, data);
        
        expect(result).toContain('<p>exists</p>');
        // Should keep the original {{ undefinedVar }} when undefined
        expect(result).toContain('{{ undefinedVar }}');
    });
});