// 纪念日应用 - JavaScript
(function() {
  'use strict';

  const STORAGE_KEY = 'anniversary_data';
  let anniversaries = [];
  let editingId = null;
  let currentTab = 'upcoming';
  let searchQuery = '';
  let isSearching = false;

  // DOM 元素
  const anniversaryList = document.getElementById('anniversaryList');
  const emptyState = document.getElementById('emptyState');
  const noResults = document.getElementById('noResults');
  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modalTitle');
  const addBtn = document.getElementById('addBtn');
  const closeBtn = document.getElementById('closeBtn');
  const anniversaryForm = document.getElementById('anniversaryForm');
  const deleteBtn = document.getElementById('deleteBtn');
  const titleInput = document.getElementById('title');
  const dateInput = document.getElementById('date');
  const categoryInput = document.getElementById('category');
  const isLunarCheckbox = document.getElementById('isLunar');
  const iconOptions = document.querySelectorAll('.icon-option');
  const searchBtn = document.getElementById('searchBtn');
  const searchBar = document.getElementById('searchBar');
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const moreBtn = document.getElementById('moreBtn');
  const moreMenu = document.getElementById('moreMenu');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const importFile = document.getElementById('importFile');
  const tabs = document.querySelectorAll('.tab');
  const toast = document.getElementById('toast');
  const totalCount = document.getElementById('totalCount');
  const upcomingCount = document.getElementById('upcomingCount');
  const passedCount = document.getElementById('passedCount');

  let selectedIcon = '💕';

  // 初始化
  function init() {
    loadData();
    bindEvents();
    render();
  }

  // 加载数据
  function loadData() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      anniversaries = data ? JSON.parse(data) : [];
    } catch (e) {
      anniversaries = [];
    }
  }

  // 保存数据
  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(anniversaries));
    } catch (e) {
      console.warn('无法保存数据到本地存储');
    }
  }

  // 绑定事件
  function bindEvents() {
    addBtn.addEventListener('click', () => openModal());
    closeBtn.addEventListener('click', () => closeModal());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    anniversaryForm.addEventListener('submit', handleSubmit);
    deleteBtn.addEventListener('click', handleDelete);

    iconOptions.forEach(btn => {
      btn.addEventListener('click', () => {
        selectedIcon = btn.dataset.icon;
        iconOptions.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // 搜索功能
    searchBtn.addEventListener('click', toggleSearch);
    searchInput.addEventListener('input', handleSearch);
    searchClear.addEventListener('click', clearSearch);

    // 更多菜单
    moreBtn.addEventListener('click', toggleMenu);
    document.addEventListener('click', (e) => {
      if (!moreBtn.contains(e.target) && !moreMenu.contains(e.target)) {
        moreMenu.classList.remove('show');
      }
    });

    // 导入导出
    exportBtn.addEventListener('click', exportData);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importData);

    // 标签页
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        render();
      });
    });
  }

  // 切换搜索栏
  function toggleSearch() {
    isSearching = !isSearching;
    searchBar.classList.toggle('show', isSearching);
    if (!isSearching) clearSearch();
    else setTimeout(() => searchInput.focus(), 100);
  }

  // 处理搜索
  function handleSearch(e) {
    searchQuery = e.target.value.trim().toLowerCase();
    searchClear.style.display = searchQuery ? 'flex' : 'none';
    render();
  }

  // 清除搜索
  function clearSearch() {
    searchQuery = '';
    searchInput.value = '';
    searchClear.style.display = 'none';
    render();
  }

  // 切换菜单
  function toggleMenu(e) {
    e.stopPropagation();
    moreMenu.classList.toggle('show');
  }

  // 导出数据
  function exportData() {
    moreMenu.classList.remove('show');
    const dataStr = JSON.stringify(anniversaries, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `纪念日备份_${formatDateForFile(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('数据已导出');
  }

  // 导入数据
  function importData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (Array.isArray(data)) {
          anniversaries = data;
          saveData();
          render();
          showToast(`成功导入 ${data.length} 条记录`);
        } else {
          showToast('文件格式不正确');
        }
      } catch (err) {
        showToast('导入失败，请检查文件');
      }
    };
    reader.readAsText(file);
    importFile.value = '';
    moreMenu.classList.remove('show');
  }

  // 打开弹窗
  function openModal(anniversary = null) {
    editingId = anniversary ? anniversary.id : null;
    modalTitle.textContent = anniversary ? '编辑纪念日' : '添加纪念日';
    deleteBtn.style.display = anniversary ? 'block' : 'none';

    if (anniversary) {
      titleInput.value = anniversary.title;
      dateInput.value = anniversary.date;
      categoryInput.value = anniversary.category || 'personal';
      isLunarCheckbox.checked = anniversary.isLunar || false;
      selectedIcon = anniversary.icon || '💕';
    } else {
      titleInput.value = '';
      dateInput.value = '';
      categoryInput.value = 'personal';
      isLunarCheckbox.checked = false;
      selectedIcon = '💕';
    }

    iconOptions.forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.icon === selectedIcon);
    });

    modal.classList.add('show');
    setTimeout(() => titleInput.focus(), 100);
  }

  // 关闭弹窗
  function closeModal() {
    modal.classList.remove('show');
    editingId = null;
  }

  // 处理提交
  function handleSubmit(e) {
    e.preventDefault();

    const title = titleInput.value.trim();
    const date = dateInput.value;

    if (!title || !date) return;

    if (editingId) {
      const index = anniversaries.findIndex(a => a.id === editingId);
      if (index !== -1) {
        anniversaries[index] = {
          ...anniversaries[index],
          title,
          date,
          icon: selectedIcon,
          category: categoryInput.value,
          isLunar: isLunarCheckbox.checked
        };
      }
      showToast('修改成功');
    } else {
      anniversaries.push({
        id: Date.now().toString(),
        title,
        date,
        icon: selectedIcon,
        category: categoryInput.value,
        isLunar: isLunarCheckbox.checked
      });
      showToast('添加成功');
    }

    saveData();
    render();
    closeModal();
  }

  // 处理删除
  function handleDelete() {
    if (!editingId) return;
    
    if (confirm('确定要删除这个纪念日吗？')) {
      anniversaries = anniversaries.filter(a => a.id !== editingId);
      saveData();
      render();
      closeModal();
      showToast('已删除');
    }
  }

  // 计算倒计时
  function calculateCountdown(anniversary) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const targetDate = new Date(anniversary.date);
    const startDate = new Date(anniversary.date);
    
    let nextAnniversary = new Date(targetDate);
    let years = 0;
    
    while (nextAnniversary < today) {
      nextAnniversary.setFullYear(nextAnniversary.getFullYear() + 1);
      years++;
    }
    
    const diffTime = nextAnniversary.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const totalDays = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const totalYears = Math.floor(totalDays / 365) || years;
    
    let status = '';
    let cardClass = '';
    
    if (diffDays === 0) {
      status = '🎉 今天就是这一天！';
      cardClass = 'today';
    } else if (diffDays === 1) {
      status = '⏰ 明天就是这一天！';
      cardClass = 'soon';
    } else if (diffDays <= 7) {
      status = '🔥 即将到来！';
      cardClass = 'soon';
    } else if (diffDays <= 30) {
      status = '📅 即将到来';
    }
    
    return {
      days: diffDays,
      years: totalYears,
      status,
      cardClass,
      nextDate: formatDate(nextAnniversary)
    };
  }

  // 格式化日期
  function formatDate(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}月${day}日`;
  }

  // 格式化日期显示
  function formatDateDisplay(dateStr) {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}年${month}月${day}日`;
  }

  // 格式化文件日期
  function formatDateForFile(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  // 获取分类名称
  function getCategoryName(category) {
    const names = {
      personal: '个人',
      family: '家庭',
      love: '爱情',
      career: '事业'
    };
    return names[category] || '个人';
  }

  // 显示 Toast
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }

  // HTML 转义
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 渲染列表
  function render() {
    // 更新统计
    totalCount.textContent = anniversaries.length ? `${anniversaries.length}个` : '';
    
    let filtered = [...anniversaries];
    
    // 搜索过滤
    if (searchQuery) {
      filtered = filtered.filter(a => 
        a.title.toLowerCase().includes(searchQuery)
      );
    }
    
    // 计算每个纪念日的倒计时
    filtered = filtered.map(a => ({
      ...a,
      countdown: calculateCountdown(a)
    }));
    
    // 分类过滤
    if (currentTab === 'upcoming') {
      filtered = filtered.filter(a => a.countdown.days > 0);
    } else {
      filtered = filtered.filter(a => a.countdown.days <= 0);
    }
    
    // 排序
    filtered.sort((a, b) => a.countdown.days - b.countdown.days);
    
    // 更新标签页计数
    const upcoming = anniversaries.filter(a => calculateCountdown(a).days > 0).length;
    const passed = anniversaries.filter(a => calculateCountdown(a).days <= 0).length;
    upcomingCount.textContent = upcoming;
    passedCount.textContent = passed;
    
    // 渲染
    if (anniversaries.length === 0) {
      anniversaryList.innerHTML = '';
      emptyState.classList.add('show');
      noResults.classList.remove('show');
    } else if (filtered.length === 0) {
      anniversaryList.innerHTML = '';
      emptyState.classList.remove('show');
      noResults.classList.add('show');
    } else {
      noResults.classList.remove('show');
      emptyState.classList.remove('show');
      
      anniversaryList.innerHTML = filtered.map(anniversary => `
        <div class="anniversary-card ${anniversary.countdown.cardClass}" 
             data-id="${anniversary.id}" 
             data-category="${anniversary.category || 'personal'}">
          <div class="card-header">
            <span class="card-icon">${anniversary.icon}</span>
            <div class="card-info">
              <div class="card-title">${escapeHtml(anniversary.title)}</div>
              <div class="card-date">${formatDateDisplay(anniversary.date)} ${anniversary.isLunar ? '(农历)' : ''}</div>
            </div>
            <span class="card-category">${getCategoryName(anniversary.category)}</span>
          </div>
          <div class="card-countdown">
            <div class="countdown-wrapper">
              <span class="countdown-days">${anniversary.countdown.days === 0 ? '今天' : anniversary.countdown.days}</span>
              ${anniversary.countdown.days !== 0 ? '<span class="countdown-label">天后</span>' : ''}
            </div>
            ${anniversary.countdown.status ? `<div class="countdown-status">${anniversary.countdown.status}</div>` : ''}
          </div>
          <div class="card-footer">
            <span class="years-display">第 ${anniversary.countdown.years} 年</span>
            <span class="next-date">下次 ${anniversary.countdown.nextDate}</span>
          </div>
        </div>
      `).join('');

      document.querySelectorAll('.anniversary-card').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.id;
          const anniversary = anniversaries.find(a => a.id === id);
          if (anniversary) openModal(anniversary);
        });
      });
    }
  }

  // 启动应用
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
