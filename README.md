# HTML Constructor

A powerful, lightweight template engine with **Svelte-like syntax** for server-side rendering. Transform your HTML templates with dynamic variables, conditionals, loops, and includes using familiar `{{ }}` notation.

## Features

✨ **Svelte-like Syntax** - Use `{{ }}` for variables, `{{ #if }}`, `{{ #each }}`, and `{{ #render }}`  
🚀 **High Performance** - Renders complex templates in ~1-2ms  
🗜️ **HTML Minification** - Built-in minification with 60%+ size reduction  
🔄 **Sync & Async** - Both synchronous and asynchronous rendering functions  
📁 **File Includes** - Template composition with `{{ #render "file.html" }}`  
🎯 **TypeScript** - Full TypeScript support with comprehensive types  
🔧 **Zero Dependencies*** - Minimal footprint (*html-minifier-terser for async minification)

## Installation

```bash
npm install html-constructor
# or
pnpm add html-constructor
# or  
yarn add html-constructor
```

## Quick Start

```typescript
import { renderSync, renderAsync } from 'html-constructor';

const template = `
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
  title: 'User Dashboard',
  showUsers: true,
  users: [
    { name: 'Alice', age: 28 },
    { name: 'Bob', age: 32 }
  ]
};

// Synchronous rendering
const result = renderSync(template, data);

// Asynchronous rendering with minification
const minified = await renderAsync(template, data, { minify: true });
```

## API Reference

### Types

#### `Constructor`
```typescript
type Constructor = {
  [key: string]: string | number | boolean | undefined | Constructor[] | Constructor;
}
```

#### `RenderConfig`  
```typescript
type RenderConfig = {
  root?: string;    // Root directory for file includes
  minify?: boolean; // Enable HTML minification (async only)
}
```

### Functions

#### `renderSync(html, data, config?)`
**Synchronous rendering** - Blocks execution until complete, no minification.
```typescript
function renderSync(
  html: string, 
  data?: Constructor, 
  config?: RenderConfig
): string
```

#### `renderAsync(html, data, config?)`  
**Asynchronous rendering** - Returns Promise, supports minification.
```typescript
async function renderAsync(
  html: string,
  data?: Constructor, 
  config?: RenderConfig  
): Promise<string>
```

#### `setupCache(interval)`
**Cache management** - Setup automatic cache cleanup.
```typescript  
function setupCache(interval: number): void
```


## Template Syntax

### Variables
Replace any variable using `{{ variableName }}` syntax:

```typescript
const template = '<h1>{{ title }}</h1><p>Welcome, {{ user.name }}!</p>';
const data = { 
  title: 'My App', 
  user: { name: 'Alice' } 
};
const result = renderSync(template, data);
// Output: <h1>My App</h1><p>Welcome, Alice!</p>
```

### Conditionals
Use `{{ #if condition }}` and `{{ #else }}` for conditional rendering:

```typescript
const template = `
  {{ #if isLoggedIn }}
    <p>Welcome back, {{ user.name }}!</p>
  {{ else }}
    <p>Please log in</p>
  {{ /if }}
`;

const data = { isLoggedIn: true, user: { name: 'Alice' } };
```

### Loops  
Iterate over arrays with `{{ #each arrayName }}`:

```typescript
const template = `
  <ul>
  {{ #each items }}
    <li>{{ name }} - ${{ price }}</li>
  {{ /each }}
  </ul>
`;

const data = {
  items: [
    { name: 'Coffee', price: 4.99 },
    { name: 'Tea', price: 3.99 }
  ]
};
```

**Loop Context Variables:**
- `{{ $index }}` - Current loop index (0-based)
- `{{ $first }}` - True if first item
- `{{ $last }}` - True if last item

```typescript
const template = `
  {{ #each users }}
    <div class="{{ $first ? 'first' : '' }} {{ $last ? 'last' : '' }}">
      {{ $index }}: {{ name }}
    </div>
  {{ /each }}
`;
```

### File Includes
Include other template files with `{{ #render "filename.html" }}`:

```typescript
// main.html
const template = `
  <html>
    <body>
      {{ #render "header.html" }}
      <main>{{ content }}</main>
      {{ #render "footer.html" }}
    </body>
  </html>
`;

const config = { root: './templates' };
const result = await renderAsync(template, data, config);
```

### Nested Structures
All features work together and can be deeply nested:

```typescript
const template = `
  {{ #each categories }}
    <div class="category">
      <h2>{{ name }}</h2>
      {{ #if items.length }}
        <ul>
        {{ #each items }}
          <li>
            {{ name }} 
            {{ #if onSale }}
              <span class="sale">Sale: ${{ salePrice }}</span>
            {{ else }}
              <span class="price">${{ price }}</span>
            {{ /if }}
          </li>
        {{ /each }}
        </ul>
      {{ /if }}
    </div>
  {{ /each }}
`;
```

## Advanced Usage

### File Loading
Pass a file path ending with `.html` to load templates from disk:

```typescript
// Load from file
const result = renderSync('templates/page.html', data, { 
  root: './views' 
});
```

### Performance Optimization
Enable caching for better performance:

```typescript
import { setupCache } from 'html-constructor';

// Cache templates for 5 minutes
setupCache(5 * 60 * 1000);
```

### HTML Minification
Use async rendering for automatic HTML minification:

```typescript
const minified = await renderAsync(template, data, { 
  minify: true 
});

// Typical results:
// Original: 825 characters
// Minified: 274 characters (67% reduction)
```

## Performance

- **Template Processing**: ~1-2ms for complex nested templates
- **Minification**: ~8-10ms additional processing time  
- **Memory Usage**: Minimal footprint with optional caching
- **File Size Reduction**: 60-70% with minification enabled

## Migration from v3

The new Svelte-like syntax replaces the old tag-based system:

```typescript
// Old v3 syntax
'<repeat id="users"><p>{{ name }}</p></repeat>'

// New v4+ syntax  
'{{ #each users }}<p>{{ name }}</p>{{ /each }}'

// Old v3 conditionals (script tags)
'<script cstr id="user">if(name) return `<p>${name}</p>`</script>'

// New v4+ conditionals
'{{ #if user.name }}<p>{{ user.name }}</p>{{ /if }}'
```

## Examples

### E-commerce Product List
```typescript
const productTemplate = `
  <div class="products">
    <h1>{{ store.name }} - {{ products.length }} Products</h1>
    {{ #each products }}
      <div class="product {{ $first ? 'featured' : '' }}">
        <h3>{{ name }}</h3>
        <p class="price">${{ price }}</p>
        {{ #if inStock }}
          <button>Add to Cart</button>
        {{ else }}
          <span class="out-of-stock">Out of Stock</span>
        {{ /if }}
      </div>
    {{ /each }}
  </div>
`;
```

### Blog Post Template
```typescript  
const blogTemplate = `
  <article>
    {{ #render "blog-header.html" }}
    <div class="content">
      <h1>{{ post.title }}</h1>
      <time>{{ post.date }}</time>
      <div class="body">{{ post.content }}</div>
      
      {{ #if post.tags.length }}
        <div class="tags">
        {{ #each post.tags }}
          <span class="tag">{{ . }}</span>
        {{ /each }}
        </div>
      {{ /if }}
    </div>
    {{ #render "blog-footer.html" }}
  </article>
`;
```

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Changelog

### v4.0.0 (Latest)
- ✨ **New Svelte-like syntax** with `{{ }}` notation
- 🚀 **Major performance improvements** (~10x faster rendering)
- 🗜️ **HTML minification** support with async rendering
- 🔄 **Sync/Async API** following Node.js patterns
- 📁 **Template includes** with `{{ #render }}` directive  
- 🎯 **Full TypeScript** support with comprehensive JSDoc
- ⚡ **Nested loops and conditionals** with proper scope handling

### v3.x (Legacy)
- Tag-based syntax with `<repeat>` and `<script>` tags
- Basic templating functionality