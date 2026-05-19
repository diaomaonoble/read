// 数据存储
let books = JSON.parse(localStorage.getItem('books') || '[]');
let currentBook = null;
let currentPage = 0;
let fontSize = parseInt(localStorage.getItem('fontSize')) || 16;
let theme = localStorage.getItem('theme') || 'white';
let pageMode = localStorage.getItem('pageMode') || 'scroll';

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    renderBookList();
    setupCategoryFilter();
    setupSwipe();
});

// 渲染书籍列表
function renderBookList(category = 'all') {
    const bookList = document.getElementById('bookList');
    const emptyState = document.getElementById('emptyState');
    
    let filteredBooks = category === 'all' ? books : books.filter(b => b.category === category);
    
    if (filteredBooks.length === 0) {
        bookList.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    bookList.style.display = 'grid';
    emptyState.style.display = 'none';
    
    bookList.innerHTML = filteredBooks.map(book => `
        <div class="book-item" onclick="openBook('${book.id}')">
            <div class="book-cover">
                ${book.title.substring(0, 4)}
            </div>
            <div class="book-info">
                <div class="book-title">${book.title}</div>
                <div class="book-author">${book.author || '未知作者'}</div>
                <div class="book-progress">${Math.round((book.progress || 0) * 100)}%</div>
            </div>
        </div>
    `).join('');
}

// 分类筛选
function setupCategoryFilter() {
    const buttons = document.querySelectorAll('.category-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderBookList(btn.dataset.category);
        });
    });
}

// 显示导入弹窗
function showImport() {
    document.getElementById('importModal').style.display = 'flex';
}

// 关闭导入弹窗
function closeImport() {
    document.getElementById('importModal').style.display = 'none';
}

// 处理文件选择
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const category = document.getElementById('newBookCategory').value;
    const reader = new FileReader();
    
    reader.onload = (e) => {
        const book = {
            id: Date.now().toString(),
            title: file.name.replace(/\.[^/.]+$/, ''),
            author: '本地导入',
            category: category,
            type: file.name.split('.').pop().toLowerCase(),
            content: e.target.result,
            progress: 0,
            totalPages: 1,
            addedAt: new Date().toISOString()
        };
        
        // 如果是 TXT，计算总页数
        if (book.type === 'txt') {
            const text = e.target.result;
            book.totalPages = Math.ceil(text.length / 2000);
        }
        
        books.push(book);
        saveBooks();
        renderBookList();
        closeImport();
        
        alert('导入成功！');
    };
    
    if (file.type === 'application/pdf') {
        reader.readAsArrayBuffer(file);
    } else {
        reader.readAsText(file, 'UTF-8');
    }
}

// 打开书籍
function openBook(bookId) {
    currentBook = books.find(b => b.id === bookId);
    if (!currentBook) return;
    
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('readerScreen').style.display = 'block';
    document.getElementById('readerTitle').textContent = currentBook.title;
    
    if (currentBook.type === 'pdf') {
        showPDF();
    } else {
        showText();
    }
    
    applySettings();
}

// 显示文本内容
function showText() {
    const content = document.getElementById('readerContent');
    const pdfViewer = document.getElementById('pdfViewer');
    
    content.style.display = 'block';
    pdfViewer.style.display = 'none';
    
    if (currentBook.type === 'txt') {
        const text = currentBook.content;
        const start = currentPage * 2000;
        const end = start + 2000;
        const pageText = text.substring(start, end);
        
        content.innerHTML = pageText.replace(/\n/g, '<br>');
    } else {
        content.innerHTML = currentBook.content;
    }
    
    content.scrollTop = 0;
}

// 显示 PDF
function showPDF() {
    const content = document.getElementById('readerContent');
    const pdfViewer = document.getElementById('pdfViewer');
    
    content.style.display = 'none';
    pdfViewer.style.display = 'block';
    
    // 简化版 PDF 提示
    pdfViewer.innerHTML = `
        <div style="color: white; text-align: center; padding: 50px;">
            <p>PDF 文件需要专业阅读器</p>
            <p style="margin-top: 20px; font-size: 14px;">建议下载专门的 PDF 阅读 APP</p>
        </div>
    `;
}

// 关闭阅读器
function closeReader() {
    saveProgress();
    document.getElementById('readerScreen').style.display = 'none';
    document.getElementById('homeScreen').style.display = 'block';
    currentBook = null;
}

// 保存进度
function saveProgress() {
    if (!currentBook) return;
    
    const content = document.getElementById('readerContent');
    const scrollPercent = content.scrollTop / (content.scrollHeight - content.clientHeight);
    currentBook.progress = Math.max(0, Math.min(1, scrollPercent));
    
    saveBooks();
}

// 上一页
function prevPage() {
    if (currentPage > 0) {
        currentPage--;
        showText();
    }
}

// 下一页
function nextPage() {
    if (currentBook && currentPage < currentBook.totalPages - 1) {
        currentPage++;
        showText();
    }
}

// 显示设置
function showSettings() {
    document.getElementById('settingsPanel').style.display = 'block';
    document.getElementById('fontSizeValue').textContent = fontSize + 'px';
}

// 关闭设置
function closeSettings() {
    document.getElementById('settingsPanel').style.display = 'none';
}

// 改变字体大小
function changeFontSize(delta) {
    fontSize = Math.max(12, Math.min(32, fontSize + delta));
    document.getElementById('fontSizeValue').textContent = fontSize + 'px';
    localStorage.setItem('fontSize', fontSize);
    applySettings();
}

// 设置主题
function setTheme(newTheme) {
    theme = newTheme;
    localStorage.setItem('theme', theme);
    
    document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.theme-${theme}`).classList.add('active');
    
    applySettings();
}

// 设置翻页模式
function setPageMode(mode) {
    pageMode = mode;
    localStorage.setItem('pageMode', pageMode);
}

// 应用设置
function applySettings() {
    const content = document.getElementById('readerContent');
    content.style.fontSize = fontSize + 'px';
    content.className = 'reader-content ' + theme;
}

// 保存书籍数据
function saveBooks() {
    localStorage.setItem('books', JSON.stringify(books));
}

// 滑动翻页
function setupSwipe() {
    let startX = 0;
    let startY = 0;
    
    const reader = document.getElementById('readerScreen');
    
    reader.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    });
    
    reader.addEventListener('touchend', (e) => {
        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;
        
        const diffX = startX - endX;
        const diffY = startY - endY;
        
        if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
            if (diffX > 0) {
                nextPage();
            } else {
                prevPage();
            }
        }
    });
}

// 长按删除书籍
let longPressTimer;
document.getElementById('bookList').addEventListener('touchstart', (e) => {
    const bookItem = e.target.closest('.book-item');
    if (!bookItem) return;
    
    longPressTimer = setTimeout(() => {
        const bookId = bookItem.getAttribute('onclick').match(/'([^']+)'/)[1];
        if (confirm('确定要删除这本书吗？')) {
            books = books.filter(b => b.id !== bookId);
            saveBooks();
            renderBookList();
        }
    }, 800);
});

document.getElementById('bookList').addEventListener('touchend', () => {
    clearTimeout(longPressTimer);
});

// 防止默认触摸行为
document.addEventListener('touchmove', (e) => {
    if (e.target.closest('.reader-content')) {
        e.stopPropagation();
    }
}, { passive: false });