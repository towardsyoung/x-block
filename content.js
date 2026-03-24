// content.js
let blockedHandles = new Set();

// 从存储中加载屏蔽名单
chrome.storage.local.get(['blockedHandles'], (result) => {
  if (result.blockedHandles) {
    blockedHandles = new Set(result.blockedHandles);
    processExistingTweets();
  }
});

// 监听存储变化
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.blockedHandles) {
    blockedHandles = new Set(changes.blockedHandles.newValue);
    processExistingTweets();
  }
});

// 处理现有的推文
function processExistingTweets() {
  const tweets = document.querySelectorAll('[data-testid="tweet"]');
  tweets.forEach(processTweet);
}

// 提取用户 Handle (e.g., @username)
function getHandle(tweet) {
  const userNameDiv = tweet.querySelector('[data-testid="User-Name"]');
  if (!userNameDiv) return null;
  
  // 查找包含 @ 的链接或 span
  const links = userNameDiv.querySelectorAll('a[href^="/"]');
  for (const link of links) {
    const href = link.getAttribute('href');
    // 排除特定路径
    if (href && !['/home', '/explore', '/notifications', '/messages', '/search', '/settings'].includes(href)) {
      return href.replace('/', '');
    }
  }
  return null;
}

// 处理单个推文
function processTweet(tweet) {
  const handle = getHandle(tweet);
  if (!handle) return;

  // 1. 如果在屏蔽名单，则隐藏
  if (blockedHandles.has(handle)) {
    tweet.style.display = 'none';
    return;
  } else {
    tweet.style.display = ''; // 如果取消屏蔽，恢复显示
  }

  // 2. 添加屏蔽按钮
  injectBlockButton(tweet, handle);
}

// 注入屏蔽按钮
function injectBlockButton(tweet, handle) {
  const userNameDiv = tweet.querySelector('[data-testid="User-Name"]');
  if (!userNameDiv || userNameDiv.querySelector('.x-block-btn')) return;

  const btn = document.createElement('button');
  btn.innerText = '屏蔽此人';
  btn.className = 'x-block-btn';
  btn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addBlock(handle);
  };

  // 插入到用户信息后方
  const metadataArea = userNameDiv.querySelector('div[dir="ltr"]:last-child') || userNameDiv;
  metadataArea.appendChild(btn);
}

// 添加到屏蔽名单
function addBlock(handle) {
  blockedHandles.add(handle);
  chrome.storage.local.set({ blockedHandles: Array.from(blockedHandles) }, () => {
    console.log(`[X-Blocker] Blocked: @${handle}`);
  });
}

// 使用 MutationObserver 监听动态加载的内容
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.addedNodes.length) {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === 1) { // 元素节点
          if (node.hasAttribute('data-testid') && node.getAttribute('data-testid') === 'tweet') {
            processTweet(node);
          } else {
            const nestedTweets = node.querySelectorAll('[data-testid="tweet"]');
            nestedTweets.forEach(processTweet);
          }
        }
      });
    }
  }
});

observer.observe(document.body, { childList: true, subtree: true });
