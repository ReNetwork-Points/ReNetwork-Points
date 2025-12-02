import { ref, get, update } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { processMiningReferralBonus } from './refer.js';

// কনফিগারেশন
const MINING_DURATION_SEC = 10; // পরীক্ষার জন্য ১০ সেকেন্ড (২৪ ঘন্টার জন্য 86400 সেকেন্ড)
const REWARD_AMOUNT = 2.50; // Re Point (RP) রিওয়ার্ড

let timerInterval = null;

/**
 * বাটনে ক্লিক করলে যা ঘটবে
 */
export async function handleMiningClick(updateUICallback) {
    const currentUser = window.firebaseAuth?.currentUser;
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        const miningData = userData.miningData || {};
        
        const now = Date.now();
        const miningEnd = miningData.endTime;

        // ১. যদি ক্লেইম করার সময় হয়ে থাকে
        if (miningEnd && now > miningEnd && miningData.isMining) {
            await claimReward();
            if (updateUICallback) await updateUICallback();
        } 
        // ২. যদি মাইনিং চলছে না, নতুন করে শুরু করা
        else if (!miningData.isMining) {
            await startMining();
            if (updateUICallback) await updateUICallback();
        }
    } catch (error) {
        console.error('Error handling mining click:', error);
        showNotification('Error processing request', 'error');
    }
}

/**
 * মাইনিং শুরু করার লজিক
 */
async function startMining() {
    const currentUser = window.firebaseAuth?.currentUser;
    if (!currentUser) return;
    
    try {
        const now = Date.now();
        const endTime = now + (MINING_DURATION_SEC * 1000);
        
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}/miningData`);
        await update(userRef, {
            isMining: true,
            startTime: now,
            endTime: endTime,
            earned: 0
        });
        
        showNotification('⛏️ Mining started successfully!', 'success');
    } catch (error) {
        console.error('Error starting mining:', error);
        showNotification('❌ Failed to start mining', 'error');
    }
}

/**
 * রিওয়ার্ড ক্লেইম করার লজিক
 */
async function claimReward() {
    const currentUser = window.firebaseAuth?.currentUser;
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        const currentBalance = userData.balance || 0;
        const totalEarned = userData.totalEarned || 0;
        
        // ব্যালেন্স এবং টোটাল আর্নিং আপডেট
        await update(userRef, {
            balance: currentBalance + REWARD_AMOUNT,
            totalEarned: totalEarned + REWARD_AMOUNT,
            'miningData/isMining': false,
            'miningData/startTime': null,
            'miningData/endTime': null,
            'miningData/earned': REWARD_AMOUNT
        });
        
        showNotification(`🎉 Congratulations! You earned ${REWARD_AMOUNT} RP`, 'success');
        
        // ⭐ Referral bonus প্রসেস করা
        await processMiningReferralBonus(currentUser.uid, REWARD_AMOUNT);
        
        // ব্যালেন্স অ্যানিমেশন এফেক্ট
        const balanceDisplay = document.getElementById('balanceDisplay');
        if(balanceDisplay) {
            balanceDisplay.classList.add('text-green-600');
            balanceDisplay.style.transform = 'scale(1.2)';
            setTimeout(() => {
                balanceDisplay.classList.remove('text-green-600');
                balanceDisplay.style.transform = 'scale(1)';
            }, 600);
        }
    } catch (error) {
        console.error('Error claiming reward:', error);
        showNotification('❌ Failed to claim reward', 'error');
    }
}

/**
 * টাইমার চালু করা
 */
export function startMiningTimer(updateUICallback) {
    // পুরনো টাইমার বন্ধ করা
    if (timerInterval) clearInterval(timerInterval);
    
    // নতুন টাইমার শুরু করা
    timerInterval = setInterval(() => {
        if (updateUICallback) updateUICallback();
    }, 1000);
}

/**
 * টাইমার বন্ধ করা
 */
export function stopMiningTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

/**
 * নোটিফিকেশন দেখানো
 */
function showNotification(msg, type = 'success') {
    // চেক করি নোটিফিকেশন এলিমেন্ট আছে কিনা
    let notif = document.getElementById('notification');
    
    // যদি না থাকে তবে তৈরি করি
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
    
    // নোটিফিকেশন আপডেট
    notif.innerText = msg;
    notif.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(-50%) translateY(-100px)';
    
    // অ্যানিমেশন দিয়ে দেখানো
    setTimeout(() => {
        notif.style.opacity = '1';
        notif.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    // 3 সেকেন্ড পর লুকানো
    setTimeout(() => {
        notif.style.opacity = '0';
        notif.style.transform = 'translateX(-50%) translateY(-100px)';
    }, 3000);
}

/**
 * মাইনিং স্ট্যাটাস চেক করা
 */
export async function checkMiningStatus() {
    const currentUser = window.firebaseAuth?.currentUser;
    if (!currentUser) return null;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}/miningData`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return null;
        
        return snapshot.val();
    } catch (error) {
        console.error('Error checking mining status:', error);
        return null;
    }
}

/**
 * Re Point (RP) সম্পর্কিত তথ্য
 */
export const RE_POINT_INFO = {
    name: 'Re Point',
    symbol: 'RP',
    rewardAmount: REWARD_AMOUNT,
    miningDuration: MINING_DURATION_SEC,
    description: 'The future of digital rewards'
};

export { MINING_DURATION_SEC, REWARD_AMOUNT };