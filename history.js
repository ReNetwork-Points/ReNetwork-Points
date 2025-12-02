import { ref, get, query, orderByChild, limitToLast } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

let currentUser = null;

/**
 * Mining History পেজ ইনিশিয়ালাইজ করার ফাংশন
 */
export async function initHistory() {
    const section = document.getElementById('historySection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        return;
    }
    
    // HTML রেন্ডার করা
    if (section.innerHTML.trim() === '') {
        renderHistoryStructure(section);
        setupHistoryEvents();
    }
    
    // Data load করা
    await loadHistoryData();
}

/**
 * History পেজের HTML স্ট্রাকচার
 */
function renderHistoryStructure(container) {
    container.innerHTML = `
        <div class="flex flex-col pb-24 bg-gray-50 min-h-screen">
            
            <!-- Header with Back Button -->
            <div class="bg-gradient-to-br from-purple-500 to-indigo-600 px-5 py-6 sticky top-0 z-10 shadow-md">
                <div class="flex items-center gap-3 mb-2">
                    <button id="backToProfile" class="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h1 class="text-2xl font-bold text-white">Mining History</h1>
                </div>
                <p class="text-sm text-white/80 ml-13">Track your earning activities</p>
            </div>

            <div class="px-4 py-6 space-y-5">
                
                <!-- Summary Cards -->
                <div class="grid grid-cols-2 gap-3">
                    <div class="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-5 text-white shadow-lg">
                        <div class="text-3xl mb-2">⛏️</div>
                        <p class="text-xs text-white/80 mb-1">Total Mined</p>
                        <p id="totalMined" class="text-2xl font-bold">0</p>
                        <p class="text-xs text-white/80 mt-1">Re Points</p>
                    </div>
                    
                    <div class="bg-gradient-to-br from-purple-500 to-violet-600 rounded-2xl p-5 text-white shadow-lg">
                        <div class="text-3xl mb-2">📊</div>
                        <p class="text-xs text-white/80 mb-1">Total Sessions</p>
                        <p id="totalSessions" class="text-2xl font-bold">0</p>
                        <p class="text-xs text-white/80 mt-1">Completed</p>
                    </div>
                </div>

                <!-- Filter Tabs -->
                <div class="bg-white rounded-xl shadow-md border border-gray-200 p-2 flex gap-2">
                    <button id="filterAll" class="filter-tab active flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition">
                        All
                    </button>
                    <button id="filterMining" class="filter-tab flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition">
                        Mining
                    </button>
                    <button id="filterReferral" class="filter-tab flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition">
                        Referral
                    </button>
                </div>

                <!-- History List -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-3 border-b border-gray-200">
                        <h3 class="font-bold text-gray-800 flex items-center gap-2">
                            <span>📜</span> Activity History
                        </h3>
                    </div>
                    
                    <div id="historyList" class="divide-y divide-gray-100">
                        <!-- History items will be loaded here -->
                        <div class="flex items-center justify-center py-12 text-gray-400">
                            <div class="text-center">
                                <div class="text-5xl mb-3">📭</div>
                                <p class="text-sm font-medium">Loading history...</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Statistics -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-3 border-b border-blue-200">
                        <h3 class="font-bold text-gray-800 flex items-center gap-2">
                            <span>📈</span> Earning Breakdown
                        </h3>
                    </div>
                    
                    <div class="p-5 space-y-3">
                        <div class="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center text-white">
                                    ⛏️
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800">Mining Earnings</p>
                                    <p class="text-xs text-gray-500">From mining activities</p>
                                </div>
                            </div>
                            <p id="miningEarnings" class="text-lg font-bold text-green-600">0 RP</p>
                        </div>
                        
                        <div class="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white">
                                    🎁
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800">Referral Earnings</p>
                                    <p class="text-xs text-gray-500">From inviting friends</p>
                                </div>
                            </div>
                            <p id="referralEarnings" class="text-lg font-bold text-purple-600">0 RP</p>
                        </div>
                        
                        <div class="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white">
                                    💎
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800">Total Balance</p>
                                    <p class="text-xs text-gray-500">Current available balance</p>
                                </div>
                            </div>
                            <p id="currentBalance" class="text-lg font-bold text-blue-600">0 RP</p>
                        </div>
                    </div>
                </div>

            </div>
        </div>

        <style>
            .filter-tab {
                background: transparent;
                color: #6b7280;
                border: none;
                cursor: pointer;
            }
            
            .filter-tab.active {
                background: linear-gradient(135deg, #10b981, #059669);
                color: white;
            }
            
            .filter-tab:hover:not(.active) {
                background: #f3f4f6;
            }
        </style>
    `;
}

/**
 * Event Listeners Setup
 */
function setupHistoryEvents() {
    // Back to Profile Button
    document.getElementById('backToProfile')?.addEventListener('click', () => {
        const profileSection = document.getElementById('profileSection');
        const historySection = document.getElementById('historySection');
        
        if (profileSection && historySection) {
            historySection.classList.remove('active');
            profileSection.classList.add('active');
        }
    });

    // Filter Tabs
    const filterButtons = {
        'filterAll': 'all',
        'filterMining': 'mining',
        'filterReferral': 'referral'
    };

    for (const [btnId, filterType] of Object.entries(filterButtons)) {
        document.getElementById(btnId)?.addEventListener('click', (e) => {
            // Remove active class from all tabs
            document.querySelectorAll('.filter-tab').forEach(tab => {
                tab.classList.remove('active');
            });
            
            // Add active class to clicked tab
            e.target.classList.add('active');
            
            // Filter history
            filterHistory(filterType);
        });
    }
}

/**
 * Load History Data
 */
async function loadHistoryData() {
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        
        // Update summary cards
        const totalEarned = userData.totalEarned || 0;
        const miningEarnings = totalEarned - ((userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0));
        const referralEarnings = (userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0);
        
        document.getElementById('totalMined').innerText = totalEarned.toFixed(2);
        document.getElementById('currentBalance').innerText = (userData.balance || 0).toFixed(2) + ' RP';
        document.getElementById('miningEarnings').innerText = Math.max(0, miningEarnings).toFixed(2) + ' RP';
        document.getElementById('referralEarnings').innerText = referralEarnings.toFixed(2) + ' RP';
        
        // Generate history (mock data for now)
        await generateHistoryList(userData);
        
    } catch (error) {
        console.error('Error loading history:', error);
        showNotification("❌ Failed to load history", "error");
    }
}

/**
 * Generate History List
 */
async function generateHistoryList(userData) {
    const historyList = document.getElementById('historyList');
    if (!historyList) return;
    
    // Calculate mining sessions
    const totalEarned = userData.totalEarned || 0;
    const miningSessions = Math.floor(totalEarned / 2.5); // Assuming 2.5 RP per session
    
    // Update total sessions
    document.getElementById('totalSessions').innerText = miningSessions;
    
    if (miningSessions === 0) {
        historyList.innerHTML = `
            <div class="flex items-center justify-center py-12 text-gray-400">
                <div class="text-center">
                    <div class="text-5xl mb-3">📭</div>
                    <p class="text-sm font-medium">No mining history yet</p>
                    <p class="text-xs mt-1">Start mining to see your history!</p>
                </div>
            </div>
        `;
        return;
    }
    
    // Generate history items (showing last 20)
    let historyHTML = '';
    const maxItems = Math.min(miningSessions, 20);
    
    for (let i = 0; i < maxItems; i++) {
        const daysAgo = i * 0.5; // Approximate
        const date = new Date(Date.now() - (daysAgo * 24 * 60 * 60 * 1000));
        const timeAgo = formatTimeAgo(date);
        
        historyHTML += createHistoryItem({
            type: 'mining',
            amount: 2.5,
            date: date,
            timeAgo: timeAgo
        });
    }
    
    // Add referral earnings if any
    const referrals = userData.referrals || {};
    const referralCount = Object.keys(referrals).length;
    
    if (referralCount > 0) {
        historyHTML += createHistoryItem({
            type: 'referral',
            amount: referralCount * 50,
            date: new Date(userData.createdAt),
            timeAgo: 'Sign-up bonuses'
        });
    }
    
    historyList.innerHTML = historyHTML;
}

/**
 * Create History Item HTML
 */
function createHistoryItem(item) {
    const isMining = item.type === 'mining';
    const iconBg = isMining ? 'bg-green-100' : 'bg-purple-100';
    const iconColor = isMining ? 'text-green-600' : 'text-purple-600';
    const icon = isMining ? '⛏️' : '🎁';
    const title = isMining ? 'Mining Reward' : 'Referral Bonus';
    const amountColor = isMining ? 'text-green-600' : 'text-purple-600';
    
    return `
        <div class="history-item flex items-center justify-between p-4 hover:bg-gray-50 transition" data-type="${item.type}">
            <div class="flex items-center gap-3">
                <div class="w-12 h-12 ${iconBg} rounded-full flex items-center justify-center text-2xl">
                    ${icon}
                </div>
                <div>
                    <p class="text-sm font-semibold text-gray-800">${title}</p>
                    <p class="text-xs text-gray-500">${item.timeAgo}</p>
                </div>
            </div>
            <div class="text-right">
                <p class="text-lg font-bold ${amountColor}">+${item.amount.toFixed(2)}</p>
                <p class="text-xs text-gray-400">Re Points</p>
            </div>
        </div>
    `;
}

/**
 * Format Time Ago
 */
function formatTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Filter History
 */
function filterHistory(type) {
    const historyItems = document.querySelectorAll('.history-item');
    
    historyItems.forEach(item => {
        if (type === 'all') {
            item.style.display = 'flex';
        } else {
            const itemType = item.getAttribute('data-type');
            item.style.display = itemType === type ? 'flex' : 'none';
        }
    });
}

/**
 * Show Notification
 */
function showNotification(msg, type = 'success') {
    let notif = document.getElementById('notification');
    
    if (!notif) {
        notif = document.createElement('div');
        notif.id = 'notification';
        notif.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%) translateY(-100px);
            background-color: ${type === 'success' ? '#10b981' : '#ef4444'};
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            font-weight: 500;
            font-size: 14px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            z-index: 9999;
            transition: all 0.3s ease;
            opacity: 0;
            max-width: 90%;
        `;
        document.body.appendChild(notif);
    }
    
    notif.innerText = msg;
    notif.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(-50%) translateY(-100px)';
    
    setTimeout(() => {
        notif.style.opacity = '1';
        notif.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    setTimeout(() => {
        notif.style.opacity = '0';
        notif.style.transform = 'translateX(-50%) translateY(-100px)';
    }, 3000);
}