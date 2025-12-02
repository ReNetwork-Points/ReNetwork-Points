import { ref, get } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { 
    generateReferralCode, 
    copyReferralLink, 
    shareReferralLink,
    INITIAL_REFERRAL_BONUS,
    MINING_REFERRAL_BONUS 
} from './refer.js';

// DOM এলিমেন্ট ভেরিয়েবল
let referralCodeDisplay = null;
let referralLinkDisplay = null;
let totalReferralsDisplay = null;
let totalEarnedDisplay = null;
let lifetimeEarnedDisplay = null;
let referralListContainer = null;
let copyLinkBtn = null;
let shareLinkBtn = null;
let currentUser = null;

const BASE_URL = window.location.origin;

/**
 * ইনভাইট পেজ ইনিশিয়ালাইজ করার ফাংশন
 */
export async function initInvite() {
    console.log('Initializing invite page...'); // Debug
    
    const section = document.getElementById('inviteSection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        section.innerHTML = '<div class="p-4 text-center text-red-500">Please login first</div>';
        return;
    }
    
    console.log('Current user:', currentUser.email); // Debug
    
    // HTML স্ট্রাকচার রেন্ডার করা
    if (section.innerHTML.trim() === '') {
        renderInviteStructure(section);
    }
    
    // একটু অপেক্ষা করা যাতে DOM elements ঠিকমতো লোড হয়
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // DOM এলিমেন্ট সিলেক্ট করা
    referralCodeDisplay = document.getElementById('referralCodeDisplay');
    referralLinkDisplay = document.getElementById('referralLinkDisplay');
    totalReferralsDisplay = document.getElementById('totalReferralsDisplay');
    totalEarnedDisplay = document.getElementById('totalEarnedDisplay');
    lifetimeEarnedDisplay = document.getElementById('lifetimeEarnedDisplay');
    referralListContainer = document.getElementById('referralListContainer');
    copyLinkBtn = document.getElementById('copyLinkBtn');
    shareLinkBtn = document.getElementById('shareLinkBtn');
    
    // ইভেন্ট লিসেনার যোগ করা
    if (copyLinkBtn) {
        const newCopyBtn = copyLinkBtn.cloneNode(true);
        copyLinkBtn.parentNode.replaceChild(newCopyBtn, copyLinkBtn);
        copyLinkBtn = newCopyBtn;
        copyLinkBtn.addEventListener('click', () => copyReferralLink(referralLinkDisplay, copyLinkBtn));
        console.log('Copy button listener added');
    }
    
    if (shareLinkBtn) {
        const newShareBtn = shareLinkBtn.cloneNode(true);
        shareLinkBtn.parentNode.replaceChild(newShareBtn, shareLinkBtn);
        shareLinkBtn = newShareBtn;
        shareLinkBtn.addEventListener('click', () => shareReferralLink(referralLinkDisplay, referralCodeDisplay));
        console.log('Share button listener added');
    }
    
    // ডেটা লোড করা
    try {
        await loadInviteData();
        console.log('Invite data loaded successfully');
    } catch (error) {
        console.error('Failed to load invite data:', error);
        showNotification('Failed to load referral data', 'error');
    }
}

/**
 * ইনভাইট পেজের HTML স্ট্রাকচার
 */
function renderInviteStructure(container) {
    container.innerHTML = `
        <div class="flex flex-col px-4 pt-6 pb-24">
            
            <!-- হেডার -->
            <div class="text-center mb-6">
                <div class="text-6xl mb-3">🎁</div>
                <h2 class="text-3xl font-bold text-gray-800">Invite & Earn</h2>
                <p class="text-sm text-gray-600 mt-2">Earn Re Points by inviting friends!</p>
            </div>

            <!-- রেফারেল কোড কার্ড -->
            <div class="bg-gradient-to-br from-green-500 via-green-600 to-emerald-600 rounded-2xl p-6 text-white shadow-2xl mb-6 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                <div class="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
                
                <p class="text-sm opacity-90 mb-2 relative z-10">Your Referral Code</p>
                <div class="flex items-center justify-between bg-white/20 rounded-xl px-4 py-3 backdrop-blur-sm relative z-10 border border-white/30">
                    <span id="referralCodeDisplay" class="text-2xl font-bold tracking-wider">LOADING...</span>
                    <button onclick="navigator.clipboard.writeText(document.getElementById('referralCodeDisplay').innerText); alert('Code copied!')" 
                            class="bg-white text-green-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-50 transition shadow-md">
                        📋 Copy
                    </button>
                </div>
            </div>

            <!-- রেওয়ার্ড ইনফো কার্ডস -->
            <div class="grid grid-cols-2 gap-3 mb-6">
                <div class="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border-2 border-blue-200 shadow-md">
                    <div class="text-3xl mb-2">🎉</div>
                    <p class="text-xs text-blue-700 font-semibold mb-1">Sign-up Bonus</p>
                    <p class="text-2xl font-bold text-blue-900">${INITIAL_REFERRAL_BONUS} RP</p>
                    <p class="text-xs text-blue-600 mt-1">Both of you get this!</p>
                </div>
                <div class="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border-2 border-purple-200 shadow-md">
                    <div class="text-3xl mb-2">⛏️</div>
                    <p class="text-xs text-purple-700 font-semibold mb-1">Mining Bonus</p>
                    <p class="text-2xl font-bold text-purple-900">${MINING_REFERRAL_BONUS} RP</p>
                    <p class="text-xs text-purple-600 mt-1">Per 100 RP they mine</p>
                </div>
            </div>

            <!-- রেফারেল লিংক -->
            <div class="bg-white rounded-xl p-5 shadow-lg border border-gray-200 mb-6">
                <p class="text-sm text-gray-700 mb-3 font-semibold flex items-center gap-2">
                    🔗 Share Your Link
                </p>
                <div class="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-3 mb-4 border border-gray-300">
                    <input type="text" 
                           id="referralLinkDisplay" 
                           value="Loading..." 
                           readonly 
                           class="flex-1 bg-transparent text-sm text-gray-700 outline-none font-mono">
                </div>
                <div class="flex gap-3">
                    <button id="copyLinkBtn" 
                            class="flex-1 bg-gray-800 text-white py-3 rounded-lg text-sm font-semibold hover:bg-gray-900 transition flex items-center justify-center gap-2 shadow-md">
                        📋 Copy Link
                    </button>
                    <button id="shareLinkBtn" 
                            class="flex-1 bg-green-600 text-white py-3 rounded-lg text-sm font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 shadow-md">
                        📤 Share
                    </button>
                </div>
            </div>

            <!-- স্ট্যাটিস্টিক্স -->
            <div class="grid grid-cols-3 gap-3 mb-6">
                <div class="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                    <p class="text-xs text-gray-500 mb-1">Total Friends</p>
                    <p id="totalReferralsDisplay" class="text-2xl font-bold text-gray-800">0</p>
                </div>
                <div class="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                    <p class="text-xs text-gray-500 mb-1">Sign-up Bonus</p>
                    <p id="totalEarnedDisplay" class="text-2xl font-bold text-green-600">0</p>
                </div>
                <div class="bg-white rounded-xl p-4 shadow-md border border-gray-200 text-center">
                    <p class="text-xs text-gray-500 mb-1">Mining Bonus</p>
                    <p id="lifetimeEarnedDisplay" class="text-2xl font-bold text-purple-600">0</p>
                </div>
            </div>

            <!-- রেফারেল লিস্ট -->
            <div class="bg-white rounded-xl p-5 shadow-lg border border-gray-200">
                <h3 class="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
                    👥 Your Referrals
                </h3>
                <div id="referralListContainer" class="space-y-3">
                    <!-- রেফারেল লিস্ট এখানে দেখাবে -->
                    <div class="text-center py-12 text-gray-400">
                        <div class="text-5xl mb-3">📭</div>
                        <p class="text-sm font-medium">No referrals yet</p>
                        <p class="text-xs mt-1">Start inviting friends to earn rewards!</p>
                    </div>
                </div>
            </div>

            <!-- কিভাবে কাজ করে -->
            <div class="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border-2 border-blue-200 shadow-md">
                <h4 class="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
                    💡 How Rewards Work
                </h4>
                <div class="space-y-2">
                    <div class="flex items-start gap-3">
                        <div class="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">1</div>
                        <p class="text-xs text-blue-800 leading-relaxed">Share your referral code or link with friends</p>
                    </div>
                    <div class="flex items-start gap-3">
                        <div class="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">2</div>
                        <p class="text-xs text-blue-800 leading-relaxed">When they sign up, both get <span class="font-bold">${INITIAL_REFERRAL_BONUS} RP</span> instantly!</p>
                    </div>
                    <div class="flex items-start gap-3">
                        <div class="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">3</div>
                        <p class="text-xs text-blue-800 leading-relaxed">Earn <span class="font-bold">${MINING_REFERRAL_BONUS} RP</span> every time they mine <span class="font-bold">100 RP</span></p>
                    </div>
                    <div class="flex items-start gap-3">
                        <div class="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">4</div>
                        <p class="text-xs text-blue-800 leading-relaxed">Keep earning as they continue mining - passive income!</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * ইনভাইট ডেটা লোড করা
 */
async function loadInviteData() {
    if (!currentUser) {
        console.error('❌ No current user');
        return;
    }
    
    console.log('📥 Loading invite data for user:', currentUser.uid);
    
    let userData = {};
    let referralCode = null;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (snapshot.exists()) {
            userData = snapshot.val();
            console.log('📊 User data loaded');
        }
        
        // রেফারেল কোড চেক করা
        referralCode = userData.referralCode;
        
        if (!referralCode) {
            console.log('🆕 Generating new referral code...');
            referralCode = await generateReferralCode(currentUser);
            console.log('✅ Generated referral code:', referralCode);
        }
        
    } catch (error) {
        console.error('❌ Database Error:', error.message);
        
        // Fallback code
        if (!referralCode) {
            referralCode = generateTemporaryCode();
        }
    }
    
    if (!referralCode) {
        referralCode = 'ERROR';
        console.error('❌ Failed to generate any code');
    }
    
    // UI আপডেট করা
    updateInviteUI(referralCode, userData);
    
    console.log('🎉 Invite page loaded!');
}

/**
 * Temporary কোড তৈরি
 */
function generateTemporaryCode() {
    const uidPart = currentUser.uid.substring(currentUser.uid.length - 6).toUpperCase();
    const randomPart = Math.random().toString(36).substring(2, 4).toUpperCase();
    return uidPart + randomPart;
}

/**
 * UI আপডেট করা
 */
function updateInviteUI(referralCode, userData = {}) {
    console.log('🎨 Updating UI with code:', referralCode);
    
    // রেফারেল কোড দেখানো
    if (referralCodeDisplay) {
        referralCodeDisplay.innerText = referralCode;
    }
    
    // রেফারেল লিংক দেখানো
    const referralLink = `${BASE_URL}/signup.html?ref=${referralCode}`;
    if (referralLinkDisplay) {
        referralLinkDisplay.value = referralLink;
    }
    
    // স্ট্যাটিস্টিক্স
    const referrals = userData.referrals || {};
    const referralCount = Object.keys(referrals).length;
    const signupBonus = referralCount * INITIAL_REFERRAL_BONUS;
    const miningBonus = userData.referralMiningEarnings || 0;
    
    if (totalReferralsDisplay) {
        totalReferralsDisplay.innerText = referralCount;
    }
    
    if (totalEarnedDisplay) {
        totalEarnedDisplay.innerText = signupBonus;
    }
    
    if (lifetimeEarnedDisplay) {
        lifetimeEarnedDisplay.innerText = miningBonus.toFixed(0);
    }
    
    // রেফারেল লিস্ট
    loadReferralList(referrals);
}

/**
 * রেফারেল লিস্ট লোড করা
 */
async function loadReferralList(referrals) {
    if (!referralListContainer) return;
    
    if (!referrals || Object.keys(referrals).length === 0) {
        referralListContainer.innerHTML = `
            <div class="text-center py-12 text-gray-400">
                <div class="text-5xl mb-3">📭</div>
                <p class="text-sm font-medium">No referrals yet</p>
                <p class="text-xs mt-1">Start inviting friends to earn rewards!</p>
            </div>
        `;
        return;
    }
    
    let listHTML = '';
    
    // রেফারেল লিস্ট সাজানো (নতুন আগে)
    const sortedReferrals = Object.entries(referrals).sort((a, b) => b[1].timestamp - a[1].timestamp);
    
    for (const [userId, refData] of sortedReferrals) {
        try {
            // রেফার করা ইউজারের ডেটা লোড করা
            const refUserRef = ref(window.firebaseDB, `users/${userId}`);
            const refUserSnapshot = await get(refUserRef);
            
            let userName = 'Unknown User';
            let totalMined = 0;
            
            if (refUserSnapshot.exists()) {
                const refUserData = refUserSnapshot.val();
                userName = refUserData.firstName || refUserData.email?.split('@')[0] || 'User';
                totalMined = refUserData.totalEarned || 0;
            }
            
            const joinDate = new Date(refData.timestamp).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
            });
            
            const miningBonusEarned = Math.floor(totalMined / 100) * MINING_REFERRAL_BONUS;
            
            listHTML += `
                <div class="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:shadow-md transition border border-gray-200">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md">
                            ${userName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p class="text-sm font-bold text-gray-800">${userName}</p>
                            <p class="text-xs text-gray-500">Joined ${joinDate}</p>
                            <p class="text-xs text-purple-600 font-semibold mt-0.5">⛏️ Mined: ${totalMined.toFixed(2)} RP</p>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-gray-500 mb-1">Total Earned</p>
                        <p class="text-lg font-bold text-green-600">${INITIAL_REFERRAL_BONUS + miningBonusEarned} RP</p>
                        <div class="flex gap-1 mt-1 justify-end">
                            <span class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">+${INITIAL_REFERRAL_BONUS}</span>
                            <span class="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">+${miningBonusEarned}</span>
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('Error loading referral user:', error);
        }
    }
    
    referralListContainer.innerHTML = listHTML;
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