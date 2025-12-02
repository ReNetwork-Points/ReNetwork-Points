import { ref, get, update, onValue } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

// কনফিগারেশন
const APP_VERSION = "v1.0.2";

let currentUser = null;

/**
 * প্রোফাইল পেজ ইনিশিয়ালাইজ করার ফাংশন
 */
export async function initProfile() {
    const section = document.getElementById('profileSection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        return;
    }
    
    // HTML রেন্ডার করা (যদি আগে না থাকে)
    if (section.innerHTML.trim() === '') {
        renderProfileStructure(section);
        setupProfileEvents();
    }

    // প্রতিবার পেজে আসলে নাম এবং তথ্য আপডেট করা
    updateProfileUI();
    
    // Real-time updates এর জন্য listener
    const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
    onValue(userRef, (snapshot) => {
        if (snapshot.exists()) {
            updateProfileUI();
        }
    });
}

/**
 * প্রোফাইল পেজের HTML স্ট্রাকচার
 */
function renderProfileStructure(container) {
    // ডিফল্ট নাম বা সেভ করা নাম
    const userName = currentUser?.displayName || 'Miner User';
    const userEmail = currentUser?.email || 'user@example.com';

    container.innerHTML = `
        <div class="flex flex-col pb-24">
            
            <!-- প্রোফাইল হেডার -->
            <div class="bg-gradient-to-br from-green-500 to-emerald-600 px-5 pt-10 pb-8">
                <div class="flex items-center gap-4 mb-6">
                    <div class="relative">
                        <div class="w-20 h-20 bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/30 shadow-xl">
                            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}" alt="Avatar" class="w-full h-full rounded-full bg-green-50">
                        </div>
                        <div class="absolute -bottom-1 -right-1 w-7 h-7 bg-white border-4 border-green-500 rounded-full flex items-center justify-center shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-green-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                            </svg>
                        </div>
                    </div>
                    <div class="flex-1 text-white">
                        <h2 id="profileName" class="text-2xl font-bold leading-tight mb-1">${userName}</h2>
                        <p id="profileEmail" class="text-sm text-white/80 mb-2">${userEmail}</p>
                        <button id="editProfileBtn" class="text-xs bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full font-medium hover:bg-white/30 transition">
                            ✏️ Edit Profile
                        </button>
                    </div>
                </div>
                
                <!-- স্ট্যাট কার্ড -->
                <div class="grid grid-cols-2 gap-3">
                    <div class="bg-white/20 backdrop-blur-sm rounded-xl p-4 text-center border border-white/30">
                        <p class="text-xs text-white/80 uppercase font-semibold mb-1">Status</p>
                        <p class="font-bold text-white text-base">Active Miner</p>
                    </div>
                    <div class="bg-white/20 backdrop-blur-sm rounded-xl p-4 text-center border border-white/30">
                        <p class="text-xs text-white/80 uppercase font-semibold mb-1">Member Since</p>
                        <p id="memberSince" class="font-bold text-white text-base">Loading...</p>
                    </div>
                </div>
            </div>

            <!-- সেটিংস মেনু -->
            <div class="px-4 mt-6 space-y-5">
                
                <!-- Quick Stats -->
                <div class="grid grid-cols-3 gap-3">
                    <div class="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 text-center border border-blue-200 shadow-sm">
                        <div class="text-2xl mb-1">💰</div>
                        <p class="text-xs text-blue-700 font-medium mb-1">Balance</p>
                        <p class="text-lg font-bold text-blue-900" id="quickBalance">0</p>
                    </div>
                    <div class="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 text-center border border-purple-200 shadow-sm">
                        <div class="text-2xl mb-1">⛏️</div>
                        <p class="text-xs text-purple-700 font-medium mb-1">Earned</p>
                        <p class="text-lg font-bold text-purple-900" id="quickEarned">0</p>
                    </div>
                    <div class="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 text-center border border-green-200 shadow-sm">
                        <div class="text-2xl mb-1">👥</div>
                        <p class="text-xs text-green-700 font-medium mb-1">Referrals</p>
                        <p class="text-lg font-bold text-green-900" id="quickReferrals">0</p>
                    </div>
                </div>

                <!-- একাউন্ট সেকশন -->
                <div>
                    <h3 class="text-xs font-bold text-gray-500 uppercase mb-3 px-1 flex items-center gap-2">
                        <span>⚙️</span> Account Settings
                    </h3>
                    <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                        ${createMenuItem('accountInfoBtn', 'Account Information', 'user', '🔐')}
                        ${createMenuItem('referralCodeBtn', 'My Referral Code', 'gift', '📋')}
                    </div>
                </div>

                <!-- স্ট্যাটিস্টিক্স সেকশন -->
                <div>
                    <h3 class="text-xs font-bold text-gray-500 uppercase mb-3 px-1 flex items-center gap-2">
                        <span>📊</span> My Statistics
                    </h3>
                    <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                        ${createMenuItem('earningsBtn', 'Total Earnings', 'currency-dollar', '0 RP')}
                        ${createMenuItem('miningStatsBtn', 'Mining History', 'chart', '0')}
                        ${createMenuItem('referralsBtn', 'Total Referrals', 'users', '0')}
                    </div>
                </div>

                <!-- সাপোর্ট সেকশন -->
                <div>
                    <h3 class="text-xs font-bold text-gray-500 uppercase mb-3 px-1 flex items-center gap-2">
                        <span>💬</span> Support & Community
                    </h3>
                    <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                        ${createMenuItem('whitepaperBtn', 'Whitepaper', 'document-text', '📄')}
                        ${createMenuItem('telegramBtn', 'Join Telegram', 'paper-airplane', '✈️')}
                        ${createMenuItem('twitterBtn', 'Follow on X', 'hashtag', '🐦')}
                        ${createMenuItem('supportBtn', 'Help & Support', 'support', '❓')}
                    </div>
                </div>

                <!-- অ্যাপ ইনফো -->
                <div class="bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-5 border border-gray-200 text-center shadow-sm">
                    <div class="w-16 h-16 bg-green-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                        <span class="text-white font-bold text-2xl">RP</span>
                    </div>
                    <h4 class="font-bold text-gray-800 mb-1">Re Network</h4>
                    <p class="text-xs text-gray-500 mb-2">The Future of Digital Mining</p>
                    <p class="text-[10px] text-gray-400">Version ${APP_VERSION}</p>
                </div>

                <!-- লগআউট বাটন -->
                <button id="logoutBtn" class="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-4 rounded-2xl font-semibold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Log Out
                </button>

                <div class="h-4"></div>
            </div>
        </div>
    `;
}

/**
 * মেনু আইটেম জেনারেটর হেল্পার
 */
function createMenuItem(id, text, iconName, emoji = '') {
    // আইকন ম্যাপ
    const icons = {
        'lock': 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
        'user': 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
        'users': 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
        'currency-dollar': 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        'globe': 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        'moon': 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
        'document-text': 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
        'paper-airplane': 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
        'hashtag': 'M7 20l4-16m2 16l4-16M6 9h14M4 15h14',
        'gift': 'M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7',
        'chart': 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
        'support': 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
    };

    return `
        <button id="${id}" class="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center text-gray-600 shadow-sm border border-gray-200">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${icons[iconName]}" />
                    </svg>
                </div>
                <span class="text-sm font-semibold text-gray-800">${text}</span>
            </div>
            <div class="flex items-center gap-2">
                ${emoji ? `<span id="${id}Value" class="text-base">${emoji}</span>` : `<span id="${id}Value" class="text-xs text-gray-500 font-medium"></span>`}
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
            </div>
        </button>
    `;
}

/**
 * ইভেন্ট লিসেনার সেটআপ
 */
function setupProfileEvents() {
    // নাম এডিট করা
    document.getElementById('editProfileBtn')?.addEventListener('click', async () => {
        if (!currentUser) return;
        
        const currentName = currentUser.displayName || '';
        const newName = prompt("Enter your display name:", currentName);
        
        if (newName && newName.trim() !== "") {
            try {
                // Firebase Auth এ নাম আপডেট
                const { updateProfile } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
                await updateProfile(currentUser, {
                    displayName: newName.trim()
                });
                
                // Database এও আপডেট
                const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
                await update(userRef, {
                    firstName: newName.trim()
                });
                
                updateProfileUI();
                showNotification("✅ Profile updated successfully!", "success");
            } catch (error) {
                console.error('Error updating profile:', error);
                showNotification("❌ Failed to update profile", "error");
            }
        }
    });

    // রেফারেল কোড দেখানো
    document.getElementById('referralCodeBtn')?.addEventListener('click', async () => {
        if (!currentUser) return;
        
        try {
            const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
            const snapshot = await get(userRef);
            
            if (snapshot.exists()) {
                const userData = snapshot.val();
                const code = userData.referralCode || 'Not Generated';
                
                // Copy to clipboard
                if (code !== 'Not Generated') {
                    navigator.clipboard.writeText(code);
                    showNotification(`✅ Referral Code Copied: ${code}`, "success");
                } else {
                    showNotification("⚠️ Referral code not found", "error");
                }
            }
        } catch (error) {
            console.error('Error fetching referral code:', error);
            showNotification("❌ Failed to get referral code", "error");
        }
    });

    // একাউন্ট ইনফরমেশন পেজে যাওয়া
    document.getElementById('accountInfoBtn')?.addEventListener('click', async () => {
        if (!currentUser) return;
        
        try {
            // Import account.js dynamically
            const { initAccount } = await import('./account.js');
            
            // Hide profile section
            const profileSection = document.getElementById('profileSection');
            const accountSection = document.getElementById('accountSection');
            
            if (profileSection && accountSection) {
                profileSection.classList.remove('active');
                accountSection.classList.add('active');
                
                // Initialize account page
                await initAccount();
            }
        } catch (error) {
            console.error('Error opening account page:', error);
            showNotification("❌ Failed to open account page", "error");
        }
    });

    // Mining Stats (History Page)
    document.getElementById('miningStatsBtn')?.addEventListener('click', async () => {
        if (!currentUser) return;
        
        try {
            // Import history.js dynamically
            const { initHistory } = await import('./history.js');
            
            // Hide profile section
            const profileSection = document.getElementById('profileSection');
            const historySection = document.getElementById('historySection');
            
            if (profileSection && historySection) {
                profileSection.classList.remove('active');
                historySection.classList.add('active');
                
                // Initialize history page
                await initHistory();
            }
        } catch (error) {
            console.error('Error opening history page:', error);
            showNotification("❌ Failed to open history page", "error");
        }
    });

    // লগআউট
    document.getElementById('logoutBtn')?.addEventListener('click', async () => {
        if(confirm("Are you sure you want to logout?")) {
            try {
                const loading = document.getElementById('loading');
                if(loading) loading.style.display = 'flex';
                
                await window.firebaseAuth.signOut();
                
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 500);
            } catch (error) {
                console.error('Logout error:', error);
                showNotification("❌ Failed to logout", "error");
            }
        }
    });

    // সোশ্যাল এবং অন্যান্য বাটন
    const links = {
        'telegramBtn': 'https://telegram.org',
        'twitterBtn': 'https://twitter.com',
        'whitepaperBtn': 'whitepaper.html',
        'supportBtn': '#'
    };

    for (const [id, url] of Object.entries(links)) {
        document.getElementById(id)?.addEventListener('click', () => {
            if(url === '#') {
                showNotification("🔜 This feature is coming soon!", "success");
            } else if (url === 'whitepaper.html') {
                window.location.href = url;
            } else {
                window.open(url, '_blank');
                showNotification("🌐 Opening in new tab...", "success");
            }
        });
    }
}

/**
 * UI আপডেট করা
 */
async function updateProfileUI() {
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        
        // নাম আপডেট
        const nameEl = document.getElementById('profileName');
        if (nameEl) {
            nameEl.innerText = userData.firstName || currentUser.displayName || 'User';
        }
        
        // ইমেইল আপডেট
        const emailEl = document.getElementById('profileEmail');
        if (emailEl) {
            emailEl.innerText = userData.email || currentUser.email;
        }
        
        // Member Since আপডেট
        const memberSinceEl = document.getElementById('memberSince');
        if (memberSinceEl && userData.createdAt) {
            const joinDate = new Date(userData.createdAt);
            const monthYear = joinDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            memberSinceEl.innerText = monthYear;
        }
        
        // Quick Stats - Balance
        const quickBalanceEl = document.getElementById('quickBalance');
        if (quickBalanceEl) {
            quickBalanceEl.innerText = (userData.balance || 0).toFixed(0);
        }
        
        // Quick Stats - Earned
        const quickEarnedEl = document.getElementById('quickEarned');
        if (quickEarnedEl) {
            quickEarnedEl.innerText = (userData.totalEarned || 0).toFixed(0);
        }
        
        // Quick Stats - Referrals
        const quickReferralsEl = document.getElementById('quickReferrals');
        if (quickReferralsEl) {
            const referrals = userData.referrals || {};
            quickReferralsEl.innerText = Object.keys(referrals).length;
        }
        
        // Total Earnings আপডেট
        const earningsEl = document.getElementById('earningsBtnValue');
        if (earningsEl) {
            const totalEarned = userData.totalEarned || 0;
            earningsEl.innerText = totalEarned.toFixed(0) + ' RP';
        }
        
        // Mining Stats
        const miningStatsEl = document.getElementById('miningStatsBtnValue');
        if (miningStatsEl) {
            const miningEarnings = (userData.totalEarned || 0) - ((userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0));
            miningStatsEl.innerText = Math.max(0, miningEarnings).toFixed(0);
        }
        
        // Total Referrals আপডেট
        const referralsEl = document.getElementById('referralsBtnValue');
        if (referralsEl) {
            const referrals = userData.referrals || {};
            referralsEl.innerText = Object.keys(referrals).length;
        }
        
        // অ্যাভাটার আপডেট
        const imgEl = document.querySelector('img[alt="Avatar"]');
        if(imgEl) {
            const displayName = userData.firstName || currentUser.displayName || 'User';
            imgEl.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`;
        }
        
    } catch (error) {
        console.error('Error updating profile UI:', error);
    }
}

/**
 * নোটিফিকেশন হেল্পার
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