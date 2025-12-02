import { ref, get, onValue } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

// কনফিগারেশন
const WITHDRAW_ENABLED = false; // Withdraw feature বন্ধ করা হয়েছে
const MIN_WITHDRAW = 10.00; // মিনিমাম উইথড্র লিমিট

let currentUser = null;

/**
 * ওয়ালেট পেজ ইনিশিয়ালাইজ করার ফাংশন
 */
export async function initWallet() {
    const section = document.getElementById('walletSection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        return;
    }
    
    if (section.innerHTML.trim() === '') {
        renderWalletStructure(section);
        setupWalletEvents();
    }

    updateWalletUI();
    
    // Real-time balance updates
    const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
    onValue(userRef, (snapshot) => {
        if (snapshot.exists()) {
            updateWalletUI();
        }
    });
}

/**
 * ওয়ালেট পেজের HTML স্ট্রাকচার
 */
function renderWalletStructure(container) {
    container.innerHTML = `
        <div class="flex flex-col pt-6 px-4 pb-24">
            
            <!-- ওয়ালেট কার্ড -->
            <div class="bg-gradient-to-br from-green-600 via-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-2xl mb-6 relative overflow-hidden">
                <!-- Background decorations -->
                <div class="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white opacity-10"></div>
                <div class="absolute bottom-0 left-0 -ml-6 -mb-6 w-24 h-24 rounded-full bg-white opacity-10"></div>
                
                <div class="relative z-10">
                    <p class="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">Total Balance</p>
                    <h2 class="text-5xl font-bold mt-1 flex items-baseline">
                        <span id="walletBalance">0.00</span>
                        <span class="text-xl font-normal text-white/80 ml-2">RP</span>
                    </h2>
                    
                    <div class="mt-6 pt-4 border-t border-white/20">
                        <div class="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p class="text-white/70 text-xs mb-1">Total Earned</p>
                                <p class="font-bold text-lg" id="totalEarned">0.00 RP</p>
                            </div>
                            <div>
                                <p class="text-white/70 text-xs mb-1">Referral Bonus</p>
                                <p class="font-bold text-lg" id="referralEarnings">0.00 RP</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Stats Cards -->
            <div class="grid grid-cols-3 gap-3 mb-6">
                <div class="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200 text-center shadow-sm">
                    <div class="text-2xl mb-1">⛏️</div>
                    <p class="text-xs text-blue-700 font-medium mb-1">Mining</p>
                    <p class="text-lg font-bold text-blue-900" id="miningEarned">0</p>
                </div>
                <div class="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200 text-center shadow-sm">
                    <div class="text-2xl mb-1">🎁</div>
                    <p class="text-xs text-purple-700 font-medium mb-1">Referrals</p>
                    <p class="text-lg font-bold text-purple-900" id="referralCount">0</p>
                </div>
                <div class="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200 text-center shadow-sm">
                    <div class="text-2xl mb-1">💰</div>
                    <p class="text-xs text-orange-700 font-medium mb-1">Bonuses</p>
                    <p class="text-lg font-bold text-orange-900" id="totalBonuses">0</p>
                </div>
            </div>

            <!-- Withdraw Notice (Disabled) -->
            <div class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-5 mb-6 shadow-sm">
                <div class="flex items-start gap-3">
                    <div class="text-3xl">🔒</div>
                    <div>
                        <h3 class="font-bold text-amber-900 mb-1">Withdrawal Coming Soon!</h3>
                        <p class="text-sm text-amber-800 leading-relaxed">
                            We're working hard to enable withdrawals. Keep mining and earning Re Points. 
                            Your balance is safe and will be available for withdrawal soon!
                        </p>
                        <div class="mt-3 flex gap-2">
                            <span class="text-xs bg-amber-200 text-amber-900 px-3 py-1 rounded-full font-medium">Coming Soon</span>
                            <span class="text-xs bg-green-200 text-green-900 px-3 py-1 rounded-full font-medium">Min: ${MIN_WITHDRAW} RP</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Earnings Breakdown -->
            <div class="bg-white rounded-xl p-5 shadow-lg border border-gray-200 mb-6">
                <h3 class="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    📊 Earnings Breakdown
                </h3>
                <div class="space-y-3">
                    <div class="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white">
                                ⛏️
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Mining Rewards</p>
                                <p class="text-xs text-gray-500">From your mining activity</p>
                            </div>
                        </div>
                        <p class="text-lg font-bold text-blue-600" id="miningTotal">0 RP</p>
                    </div>
                    
                    <div class="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-100">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white">
                                🎁
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Referral Earnings</p>
                                <p class="text-xs text-gray-500">From inviting friends</p>
                            </div>
                        </div>
                        <p class="text-lg font-bold text-purple-600" id="referralTotal">0 RP</p>
                    </div>
                    
                    <div class="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center text-white">
                                💎
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Bonus Rewards</p>
                                <p class="text-xs text-gray-500">Special bonuses & events</p>
                            </div>
                        </div>
                        <p class="text-lg font-bold text-green-600" id="bonusTotal">0 RP</p>
                    </div>
                </div>
            </div>

            <!-- Re Point Info -->
            <div class="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5 border-2 border-green-200 shadow-sm">
                <div class="flex items-center gap-3 mb-3">
                    <div class="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                        RP
                    </div>
                    <div>
                        <h3 class="font-bold text-green-900">Re Point (RP)</h3>
                        <p class="text-xs text-green-700">The future of digital rewards</p>
                    </div>
                </div>
                <div class="space-y-2 text-xs text-green-800">
                    <p class="flex items-start gap-2">
                        <span class="text-green-600 font-bold">•</span>
                        <span>Earn Re Points by mining and inviting friends</span>
                    </p>
                    <p class="flex items-start gap-2">
                        <span class="text-green-600 font-bold">•</span>
                        <span>Your balance is secure and tracked in real-time</span>
                    </p>
                    <p class="flex items-start gap-2">
                        <span class="text-green-600 font-bold">•</span>
                        <span>Withdrawal feature coming soon - keep earning!</span>
                    </p>
                </div>
            </div>
        </div>
    `;
}

/**
 * ইভেন্ট লিসেনার সেটআপ
 */
function setupWalletEvents() {
    // Currently no interactive events needed as withdraw is disabled
    console.log('Wallet events initialized (withdraw disabled)');
}

/**
 * UI আপডেট করা
 */
async function updateWalletUI() {
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        
        // Balance আপডেট
        const balanceEl = document.getElementById('walletBalance');
        if (balanceEl) {
            balanceEl.innerText = (userData.balance || 0).toFixed(2);
        }
        
        // Total Earned আপডেট
        const totalEarnedEl = document.getElementById('totalEarned');
        if (totalEarnedEl) {
            totalEarnedEl.innerText = (userData.totalEarned || 0).toFixed(2) + ' RP';
        }
        
        // Referral Earnings আপডেট
        const referralEarningsEl = document.getElementById('referralEarnings');
        if (referralEarningsEl) {
            const referralEarnings = (userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0);
            referralEarningsEl.innerText = referralEarnings.toFixed(2) + ' RP';
        }
        
        // Mining Earned (Stats Card)
        const miningEarnedEl = document.getElementById('miningEarned');
        if (miningEarnedEl) {
            const miningEarnings = (userData.totalEarned || 0) - ((userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0));
            miningEarnedEl.innerText = Math.max(0, miningEarnings).toFixed(0);
        }
        
        // Referral Count
        const referralCountEl = document.getElementById('referralCount');
        if (referralCountEl) {
            const referrals = userData.referrals || {};
            referralCountEl.innerText = Object.keys(referrals).length;
        }
        
        // Total Bonuses
        const totalBonusesEl = document.getElementById('totalBonuses');
        if (totalBonusesEl) {
            const bonuses = (userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0);
            totalBonusesEl.innerText = bonuses.toFixed(0);
        }
        
        // Earnings Breakdown - Mining Total
        const miningTotalEl = document.getElementById('miningTotal');
        if (miningTotalEl) {
            const miningEarnings = (userData.totalEarned || 0) - ((userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0));
            miningTotalEl.innerText = Math.max(0, miningEarnings).toFixed(2) + ' RP';
        }
        
        // Earnings Breakdown - Referral Total
        const referralTotalEl = document.getElementById('referralTotal');
        if (referralTotalEl) {
            const referralTotal = (userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0);
            referralTotalEl.innerText = referralTotal.toFixed(2) + ' RP';
        }
        
        // Earnings Breakdown - Bonus Total
        const bonusTotalEl = document.getElementById('bonusTotal');
        if (bonusTotalEl) {
            bonusTotalEl.innerText = '0.00 RP'; // Reserved for future bonuses
        }
        
    } catch (error) {
        console.error('Error updating wallet UI:', error);
    }
}

/**
 * নোটিফিকেশন দেখানো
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