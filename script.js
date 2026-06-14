const canvas = document.getElementById("sky"); // 空
const ctx = canvas.getContext("2d"); // キャンバス

const magSlider = document.getElementById("mag"); //　明るさスライダー
const durationSlider = document.getElementById("duration"); // 継続時間スライダー

const magValue = document.getElementById("magValue"); // 明るさ値
const durValue = document.getElementById("durValue"); // 継続時間値

const stars = []; // 星の配列

let meteor = null;

function resize(){

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    createStars();
}

window.addEventListener(
    "resize",
    resize
);

function createStars(){ // 星を生成

    stars.length = 0;
    const amountStars = 150;
    for(let i = 0 ; i < amountStars; i++){

        stars.push({

            x:Math.random()*canvas.width,

            y:Math.random()*canvas.height,

            r:Math.random()*2

        });
    }
}

const bgcolor = document.getElementById("bgcolor"); // 背景色選択
const color = document.getElementById("color"); // 流星色選択
    
function drawBackground(){ // 背景を描画

    ctx.fillStyle = bgcolor.value;

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );
}

function drawStars(){ // 星を描画

    ctx.fillStyle = "white";

    for(const s of stars){

        ctx.beginPath();

        ctx.arc(
            s.x,
            s.y,
            s.r,
            0,
            Math.PI*2
        );

        ctx.fill();
    }
}

function magnitudeToBrightness(mag){ // 明るさを流星の等級から計算

    return Math.max(
        0.1,
        Math.min(
            1,
            Math.pow(
                2.512,
                (2-mag)
            ) / 10
        )
    );
}

function spawnMeteor(){ // 流星を生成

    const mag =
        Number(magSlider.value);

    const duration =
        Number(durationSlider.value);

    meteor = {

        startX:-100,

        startY:
            100 +
            Math.random()*200,

        endX:
            canvas.width+100,

        endY:
            400 +
            Math.random()*200,

        brightness:
            magnitudeToBrightness(mag),

        duration,

        startTime:
            performance.now()
    };
}

function drawMeteor(){ // 流星を描画

    if(!meteor) return;

    const elapsed =
        (performance.now()
        - meteor.startTime)
        /1000;

    const t =
        elapsed /
        meteor.duration;

    if(t>=1){

        meteor = null;
        return;
    }

    const x =
        meteor.startX +
        (meteor.endX
        - meteor.startX)
        * t;

    const y =
        meteor.startY +
        (meteor.endY
        - meteor.startY)
        * t;

    const tail = -120;

    const gradient =
        ctx.createLinearGradient(
            x-tail,
            y-tail*0.3,
            x,
            y
        );
    const colorMap = {
        'red' : 'rgba(255, 0, 0, 1)',
        'orange' : 'rgba(255, 165, 0, 1)',
        'yellow' : 'rgba(255, 255, 0, 1)',
        'green' : 'rgba(0, 255, 0, 1)',
        'blueWhite' : 'rgb(130, 130, 244)',
        'purple' : 'rgba(128, 0, 128, 1)',
        'white' : 'rgba(255, 255, 255, 1)'
    };
    const startColor =
        colorMap[color.value] ||
        color.value ||
        'rgba(255,255,255,1)';

    gradient.addColorStop(
        0,
        startColor
    );

    gradient.addColorStop(
        1,
        `rgba(255,255,255,${meteor.brightness})`
    );

    ctx.strokeStyle =
        gradient;

    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(
        x-tail,
        y-tail*0.3
    );

    ctx.lineTo(x,y);

    ctx.stroke();
}

function animate(){ // アニメーションを実行

    requestAnimationFrame(
        animate
    );

    drawBackground();

    drawStars();

    drawMeteor();
}

magSlider.addEventListener(
    "input",
    () => {

        magValue.textContent =
            magSlider.value;
    }
);
bgcolor.addEventListener(
    "input",
    () => {
        document.body.style.backgroundColor =
            bgcolor.value;
    }
);
color.addEventListener(
    "change",
    () => {
        document.body.style.backgroundColor =
            color.value;
    }
)
durationSlider.addEventListener(
    "input",
    () => {

        durValue.textContent =
            Number(
                durationSlider.value
            ).toFixed(1);
    }
);

document
.getElementById("playBtn")
.addEventListener(
    "click",
    spawnMeteor
);

resize();

animate();