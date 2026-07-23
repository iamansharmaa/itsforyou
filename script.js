/**
 * Lumi's Magical World - Core Engine
 * Fully Updated: Bug Fixes applied for z-index, Voice API, and Cloud Ride camera zoom.
 */

// Global state
let audioCtx;
let gainNode;
let isMuted = false;
window.speechUtteranceChunk = null; // Prevent Chrome garbage collection bug for Speech Synthesis

// --- Audio Engine ---
function initAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    
    audioCtx = new AudioContext();
    
    // Create soft wind/nature ambient sound using filtered noise
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    
    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;
    
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400; 
    
    gainNode = audioCtx.createGain();
    gainNode.gain.value = 0.1;
    
    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    noiseSource.start();
}

document.getElementById('btn-mute').addEventListener('click', (e) => {
    isMuted = !isMuted;
    e.target.innerText = isMuted ? '🔇' : '🔊';
    if(gainNode) gainNode.gain.value = isMuted ? 0 : 0.1;
    if(isMuted) window.speechSynthesis.cancel();
});

// --- Speech Synthesis Engine (Fixed) ---
function speakAndType(text, keepButtons = false) {
    return new Promise(async (resolve) => {
        if(!keepButtons) document.getElementById('options-container').innerHTML = ''; 
        
        const subBox = document.getElementById('subtitle-text');
        subBox.innerHTML = '';
        
        // Handle Speech API robustly
        if (!isMuted && window.speechSynthesis) {
            window.speechSynthesis.cancel(); // clear previous
            const utterance = new SpeechSynthesisUtterance(text);
            window.speechUtteranceChunk = utterance; 
            
            const voices = speechSynthesis.getVoices();
            const preferredVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Google'));
            if (preferredVoice) utterance.voice = preferredVoice;
            
            utterance.pitch = 1.4;
            utterance.rate = 0.95;
            speechSynthesis.speak(utterance);
        }

        // Async Typing sync 
        for(let i = 0; i < text.length; i++) {
            subBox.innerHTML += text[i];
            await new Promise(r => setTimeout(r, 45)); // Typing speed
        }
        
        // Resolve immediately after typing finishes instead of waiting for unreliable Voice API end event
        setTimeout(resolve, 300);
    });
}

// --- Particle Engine ---
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor(type) {
        this.type = type;
        this.x = Math.random() * canvas.width;
        this.y = type === 'magic' ? canvas.height : Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 1 - 0.5;
        this.speedY = type === 'magic' ? (Math.random() * -3 - 1) : (Math.random() * 0.5 - 0.25);
        this.life = 1;
        this.decay = Math.random() * 0.02 + 0.005;
        if(type === 'fireflies') {
            this.color = `rgba(173, 255, 47, `;
            this.speedX = Math.random() * 2 - 1;
            this.speedY = Math.random() * 2 - 1;
        } else if(type === 'magic') {
            this.color = `rgba(0, 229, 255, `;
        } else {
            this.color = `rgba(255, 255, 255, `;
        }
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if(this.type === 'magic') {
            this.life -= this.decay;
        } else if (this.type === 'fireflies') {
            this.life = 0.5 + Math.sin(Date.now() / 300 + this.x) * 0.5; 
        } else {
            this.life = 0.5 + Math.sin(Date.now() / 500 + this.y) * 0.5;
        }
    }
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color + (this.type === 'magic' ? Math.max(0, this.life) : Math.abs(this.life)) + ')';
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color + '1)';
    }
}

function spawnParticles(amount, type) {
    for(let i=0; i<amount; i++) particles.push(new Particle(type));
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for(let i=0; i<particles.length; i++) {
        particles[i].update();
        particles[i].draw();
        if(particles[i].life <= 0 && particles[i].type === 'magic') {
            particles.splice(i, 1);
            i--;
        }
    }
    particles.forEach(p => {
        if(p.type !== 'magic') {
            if(p.x < 0) p.x = canvas.width;
            if(p.x > canvas.width) p.x = 0;
            if(p.y < 0) p.y = canvas.height;
            if(p.y > canvas.height) p.y = 0;
        }
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();

// --- Core Logic & Storyline ---
const elWorld = document.getElementById('world');
const elLumi = document.getElementById('lumi');
const elUI = document.getElementById('ui-layer');
const elOptions = document.getElementById('options-container');

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function showOptions(options) {
    elOptions.innerHTML = '';
    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'glass-btn';
        btn.innerHTML = opt.text;
        btn.onclick = () => {
            elOptions.innerHTML = '';
            opt.action();
        };
        elOptions.appendChild(btn);
    });
}

// 1. Initial Interaction
document.getElementById('btn-enter').addEventListener('click', async () => {
    document.getElementById('start-gate').style.pointerEvents = 'none';
    document.getElementById('start-gate').style.opacity = '0';
    setTimeout(() => document.getElementById('start-gate').remove(), 1000);
    
    initAudio();
    spawnParticles(100, 'stars');
    
    const loader = document.getElementById('loader');
    loader.classList.remove('hidden');
    loader.classList.add('active');
    
    await wait(1500);
    
    // Bring Lumi & UI in
    elLumi.classList.remove('hidden');
    elLumi.style.left = '50vw';
    elLumi.style.transform = 'translateX(-50%)';
    elLumi.classList.add('waving');
    
    elUI.classList.remove('hidden');
    
    await wait(1000);
    
    await speakAndType("Oh... There you are.");
    await wait(500);
    await speakAndType("I've been waiting for you.");
    elLumi.classList.remove('waving');
    
    await speakAndType("Aman told me someone very special was coming today.");
    await speakAndType("So... I spent the whole day preparing a peaceful little world.");
    await speakAndType("Just for you.");
    await wait(500);
    
    await speakAndType("Ready?", true);
    
    showOptions([
        { text: "✨ Yes, Let's Begin ✨", action: triggerMagicTransition }
    ]);
});

// 2. The Magic Transition
async function triggerMagicTransition() {
    await speakAndType("Hold my hand...");
    document.body.style.cursor = 'pointer'; 
    
    elLumi.classList.add('wand-lift');
    await wait(1000);
    
    spawnParticles(200, 'magic');
    elWorld.classList.add('magic-flash');
    
    // Hide dark loader space entirely
    const loader = document.getElementById('loader');
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 2000);

    elWorld.classList.remove('hidden');
    
    const sunMoon = document.querySelector('.sun-moon');
    const mountains = document.querySelector('.mountains');
    const base = document.querySelector('.scenery-base');
    
    sunMoon.style.transform = 'translate(-50%, -20vh)';
    await wait(500);
    mountains.style.transform = 'translateY(0)'; 
    await wait(1000);
    base.style.transform = 'translateY(0)'; 
    document.body.classList.add('day');
    
    particles = []; // Clear stars for daytime
    
    await wait(2500);
    document.body.style.cursor = 'default';
    elLumi.classList.remove('wand-lift');
    elWorld.classList.remove('magic-flash');
    
    await speakAndType("Welcome Home.");
    await wait(1000);
    
    sitByRiver();
}

// 3. Sitting by the river
async function sitByRiver() {
    elWorld.classList.add('zoom-in');
    elLumi.style.left = '45vw';
    elLumi.style.transform = 'scale(1.2)';
    
    await wait(2000);
    
    await speakAndType("So...");
    await speakAndType("How are you feeling?");
    
    showOptions([
        { text: "😊 I Love It", action: () => handleEmotion(true) },
        { text: "😐 It's Okay", action: () => handleEmotion(true) },
        { text: "😔 Not Really", action: () => handleEmotion(false) }
    ]);
}

// 4. Handling Emotions
async function handleEmotion(isPositive) {
    if (isPositive) {
        elLumi.style.transform = 'scale(1.2) translateY(-20px)'; 
        spawnParticles(50, 'magic');
        setTimeout(() => elLumi.style.transform = 'scale(1.2)', 300);
        
        await speakAndType("You know... Nature always listens.");
        await speakAndType("Maybe that's why it feels peaceful.");
        await speakAndType("What shall we do now?", true);
        
        showOptions([
            { text: "🌅 Watch Sunset", action: runSunset },
            { text: "☁ Cloud Ride", action: cloudRide },
            { text: "🌸 Change World", action: () => handleEmotion(false) }
        ]);
    } else {
        elLumi.style.transform = 'scale(1.2) rotate(5deg)';
        await speakAndType("That's okay.");
        await speakAndType("Not every place feels like home.");
        elLumi.style.transform = 'scale(1.2)';
        await speakAndType("Let's find something that does.");
        
        elLumi.classList.add('wand-lift');
        spawnParticles(150, 'magic');
        await wait(1000);
        
        // CSS Variable Override for Sakura/Autumn World
        document.documentElement.style.setProperty('--sky-day', 'linear-gradient(180deg, #FF7E5F 0%, #FEB47B 100%)');
        document.documentElement.style.setProperty('--grass-day', 'linear-gradient(180deg, #FFB7B2 0%, #E28413 100%)'); 
        document.documentElement.style.setProperty('--river-day', 'linear-gradient(180deg, #FF9A9E 0%, #FECFEF 100%)');
        
        await wait(1500);
        elLumi.classList.remove('wand-lift');
        
        await speakAndType("Better?");
        await wait(1000);
        runSunset();
    }
}

// 5. Mini activities (Updated with actual cloud creation and correct zoom logic)
async function cloudRide() {
    await speakAndType("Hold on tight!");
    
    // --- CREATE A MAGICAL CLOUD DYNAMICALLY ---
    const cloud = document.createElement('div');
    cloud.style.position = 'absolute';
    cloud.style.width = '140px';
    cloud.style.height = '40px';
    cloud.style.background = '#fff';
    cloud.style.borderRadius = '50px';
    cloud.style.bottom = '10%'; 
    cloud.style.left = '50vw';
    cloud.style.transform = 'translateX(-50%) scale(0)';
    cloud.style.transition = 'all 3s ease-in-out';
    cloud.style.zIndex = '140'; 
    cloud.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';
    
    // Cloud puffs (to make it fluffy)
    const puff1 = document.createElement('div');
    puff1.style.position = 'absolute';
    puff1.style.width = '65px';
    puff1.style.height = '65px';
    puff1.style.background = '#fff';
    puff1.style.borderRadius = '50%';
    puff1.style.top = '-30px';
    puff1.style.left = '20px';
    
    const puff2 = document.createElement('div');
    puff2.style.position = 'absolute';
    puff2.style.width = '45px';
    puff2.style.height = '45px';
    puff2.style.background = '#fff';
    puff2.style.borderRadius = '50%';
    puff2.style.top = '-15px';
    puff2.style.right = '20px';
    
    cloud.appendChild(puff1);
    cloud.appendChild(puff2);
    document.body.appendChild(cloud);
    
    // Force a browser reflow so the transition animates smoothly
    void cloud.offsetWidth;
    
    // --- ANIMATE CAMERA AND CLOUD ---
    // Camera zooms IN and pans UP into the sky
    elWorld.style.transform = 'scale(1.4) translateY(15vh)';
    
    // Lumi floats up
    elLumi.style.bottom = '55%';
    
    // Cloud floats up right under Lumi's feet and scales to full size
    cloud.style.bottom = '52%';
    cloud.style.transform = 'translateX(-50%) scale(1)';
    
    await wait(4000);
    
    await speakAndType("Everything looks smaller from up here.");
    await speakAndType("Your worries included.");
    await wait(3000);
    
    // --- RETURN TO GROUND ---
    // Smoothly return camera to normal
    elWorld.style.transform = 'scale(1) translateY(0)';
    
    // Lumi and cloud go back down
    elLumi.style.bottom = '15%'; 
    cloud.style.bottom = '10%';
    cloud.style.transform = 'translateX(-50%) scale(0)'; // shrink away
    
    await wait(3500); // Wait for animations to finish
    cloud.remove(); // Clean up the cloud element
    
    runSunset();
}

async function runSunset() {
    await speakAndType("Let's watch the day end...");
    document.body.classList.remove('day'); 
    const sunMoon = document.querySelector('.sun-moon');
    sunMoon.style.transform = 'translate(-50%, -30vh)';
    
    particles = [];
    spawnParticles(150, 'stars');
    spawnParticles(30, 'fireflies');
    
    await wait(4000);
    
    await speakAndType("Silence isn't empty.");
    await speakAndType("It's full of answers.");
    await wait(2000);
    
    await speakAndType("You know...");
    await speakAndType("Peace feels even better with good food.");
    await speakAndType("Would you like dinner?", true);
    
    showOptions([
        { text: "🌌 No, just stars", action: ending }
    ]);
}

// 6. Dinner & Ending
async function dinnerScene() {
    elLumi.classList.add('wand-lift');
    spawnParticles(200, 'magic');
    elWorld.classList.add('magic-flash');
    
    await wait(1000);
    document.querySelector('.mountains').style.opacity = '0.2';
    document.getElementById('cafe-scene').classList.remove('hidden');
    elLumi.classList.remove('wand-lift');
    elLumi.style.left = '30vw';
    
    await wait(2000);
    await speakAndType("Welcome.");
    
    const plate = document.getElementById('food-plate');
    plate.innerHTML = '🍜';
    plate.style.fontSize = '80px';
    plate.style.position = 'absolute';
    plate.style.bottom = '20px';
    plate.style.left = '40%';
    plate.style.animation = 'float-idle 2s infinite';
    
    await speakAndType("Hot Ramen. Made with magic.");
    await wait(3000);
    ending();
}

async function ending() {
    document.getElementById('cafe-scene').classList.add('hidden');
    document.querySelector('.mountains').style.opacity = '1';
    
    elWorld.style.transform = 'scale(1) translateY(0)';
    elLumi.style.left = '50vw';
    elLumi.style.transform = 'scale(1) translateX(-50%)';
    
    await wait(2000);
    await speakAndType("Thank you...");
    await speakAndType("For spending a little piece of your day with me.");
    await speakAndType("This world will always wait for you.");
    await speakAndType("Whenever life becomes loud...");
    await speakAndType("Come back.");
    await speakAndType("I'll be here.");
    
    elLumi.classList.add('waving');
    
    document.documentElement.style.setProperty('--sky-night', 'linear-gradient(180deg, #020111 0%, #20124d 50%, #000022 100%)');
    document.querySelector('.sky').style.boxShadow = 'inset 0 0 150px rgba(0, 255, 128, 0.3)';
    
    await wait(4000);
    
    document.body.style.transition = 'background 5s ease';
    elWorld.style.opacity = '0';
    elLumi.style.opacity = '0';
    elUI.style.opacity = '0';
    
    setTimeout(() => {
        document.body.innerHTML = `
            <div style="height:100vh; display:flex; justify-content:center; align-items:center; color:white; font-size:2rem; text-align:center; padding: 20px; animation: pulse 3s infinite;">
                Every beautiful journey begins with a single step...<br>and you're always welcome back. ✨
            </div>
        `;
    }, 5000);
}

// Warm up Speech Engine
if(window.speechSynthesis) {
    speechSynthesis.onvoiceschanged = () => { speechSynthesis.getVoices(); };
}