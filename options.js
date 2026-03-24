// options.js

function loadBlocks() {
  chrome.storage.local.get(['blockedHandles'], (result) => {
    const list = document.getElementById('blockList');
    const status = document.getElementById('status');
    const handles = result.blockedHandles || [];
    
    list.innerHTML = '';
    if (handles.length === 0) {
      status.innerText = '当前没有屏蔽任何人';
      return;
    }
    status.innerText = '';
    
    handles.forEach(handle => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.innerText = `@${handle}`;
      span.style.fontWeight = '500';

      const btn = document.createElement('button');
      btn.className = 'remove';
      btn.innerText = '解除屏蔽';
      btn.onclick = () => removeBlock(handle, handles);

      li.appendChild(span);
      li.appendChild(btn);
      list.appendChild(li);
    });
  });
}

function addManualBlock() {
  const input = document.getElementById('newHandle');
  const handle = input.value.trim().replace('@', '');
  if (!handle) return;

  chrome.storage.local.get(['blockedHandles'], (result) => {
    const handles = result.blockedHandles || [];
    if (!handles.includes(handle)) {
      handles.push(handle);
      chrome.storage.local.set({ blockedHandles: handles }, () => {
        input.value = '';
        loadBlocks();
      });
    }
  });
}

function removeBlock(handle, currentHandles) {
  const newHandles = currentHandles.filter(h => h !== handle);
  chrome.storage.local.set({ blockedHandles: newHandles }, loadBlocks);
}

document.addEventListener('DOMContentLoaded', () => {
  loadBlocks();
  document.getElementById('addBtn').onclick = addManualBlock;
  document.getElementById('newHandle').onkeypress = (e) => {
    if (e.key === 'Enter') addManualBlock();
  };
});
