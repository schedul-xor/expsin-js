import './style.css'
import { ExpSin } from '../lib/ExpSin.ts'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `    <h1>ExpSin Toy</h1>
    <table style="float:left;">
      <tr>
      <th>Mass</th><th>m</th>
      <td><input type="range" id="input_m_value" min="0" max="1" value="0.2" step="0.00001"></input></td>
      <td id="m_value"></td>
      <td>kg</td>
      </tr>
      <tr>
      <th>Spring constant</th><th>k</th>
      <td><input type="range" id="input_k_value" min="0" max="100" value="10" step="0.00001"></input></td>
      <td id="k_value"></td>
      <td>N/m</td>
      </tr>
      <tr>
      <th>Propotional constant of resistance</th><th>b</th>
      <td><input type="range" id="input_b_value" min="0" max="10" value="0.5" step="0.00001"></input></td>
      <td id="b_value"></td>
      <td>N s/m</td>
      </tr>
    </table>
    
    <table>
      <tr><th>romega</th><td id="input_romega"></td></tr>
      <tr><th>gamma</th><td id="input_gamma"></td></tr>
      <tr><th>omega</th><td id="input_omega"></td></tr>
    </table>
    <textarea id="input_values">
# t y min max
0 0 -3 3
0.76 1 -3 3
1.2 0 -3 3
</textarea>
    <div>
      <button id="apply_button">Apply</button>
    </div>
    <table>
      <thead>
	<tr><th>t</th><th>y</th><th>c1</th><th>c2</th></tr>
      </thead>
      <tbody id="timetable"></tbody>
    </table>
    <input id="tmp_out" type="range" min="-10000" max="10000" orient="vertical" style="height:200px;"></input>
    <svg id="chart_svg" style="width:90%;height:200px;background-color:#f9f9f9;">
      <polyline id="expsin_polyline" fill="none" stroke="black"></polyline>
      <g id="time_position">
	<line fill="none" stroke="red" x1="0" y1="0" x2="0" y2="200"></line>
      </g>
    </svg>
    <div>
      <button id="0_button">0</button>
      <button id="reverse_button">&lt;</button>
      <button id="pause_button">||</button>
      <button id="play_button">&gt;</button>
      <span id="time"></span>
    </div>
    <div>
      <table>
	<tbody>
	  <tr><th>y</th><td id="value_y"></td></tr>
	  <tr><th>v</th><td id="value_v"></td></tr>
	  <tr><th>a</th><td id="value_a"></td></tr>
	</tbody>
      </table>
    </div>
`
// Exp-sin timeline
const $timetable = document.getElementById('timetable');
const $chartSvg = <SVGSVGElement>(<unknown>document.getElementById('chart_svg'));
const $expSinePolyline = document.getElementById('expsin_polyline');
const $timePosition= document.getElementById('time_position');

const es0 = new ExpSin();

// Input
const $inputValues = <HTMLInputElement>document.getElementById('input_values');

const $inputROmega = document.getElementById('input_romega');
const $inputGamma = document.getElementById('input_gamma'); // Damping rate
const $inputOmega = document.getElementById('input_omega'); // Angular frequency of damped oscillation

const commands = [];
function rereadCommands(){
    commands.length = 0;
    
    const inputValues = $inputValues.value;
    const rows = inputValues.split("\n");
    for(let i in rows){
	const row = rows[i].trim();
	if(row[0] === '#'){continue;}
	if(row === ''){continue;}
	const tokens = row.split(' ');
      const t = Number(tokens[0]);
      const y = Number(tokens[1]);
      const minY = Number(tokens[2]);
      const maxY = Number(tokens[3]);
	commands.push([t,y,minY,maxY]);
    }
    commands.sort(function(a,b){return a[0]-b[0];});
}

function regenerateTimetable(){
  // Temporary
  es0.resetExpSins();
  for(var i in commands){
    const command = commands[i];
    const t = command[0];
    const y = command[1];
    es0.appendExpSin(t,y);
  }
  generateTimetable();
}

var $applyButton = document.getElementById('apply_button');
$applyButton.addEventListener('mousedown',function(){
    rereadCommands();
    regenerateTimetable();
});

function removeAllChildrenFromDomElement(el){
    while(el.firstChild){ el.firstChild.remove(); }
}

// Timetable

function generateTimetable(){
  removeAllChildrenFromDomElement($timetable);
  const expSinDelimiters = es0.expSinDelimiters;
  const expSinCoeffs = es0.expSinCoeffs;
  for(var i = 0;i < expSinDelimiters.length;i++){
    const expSinDelimiter = expSinDelimiters[i];
    const expSinCoeff = expSinCoeffs[i];
    const t = expSinDelimiter.t;
    const y = expSinDelimiter.y;
    
    const tr = document.createElement('tr');
    $timetable.appendChild(tr);
    
    const ttd = document.createElement('td');
    ttd.innerText = t+'';
    tr.appendChild(ttd);
    
    const ytd = document.createElement('td');
    ytd.innerText = y+'';
    tr.appendChild(ytd);
    
    const escf = [
      expSinCoeff.A,
      expSinCoeff.omega,
    ];
    for(let j = 0;j < escf.length;j++){
      const td = document.createElement('td');
      td.innerText = escf[j]+'';
      tr.appendChild(td);
    }
  }
  redrawSvgExpSinePolyline();
}

// Chart

const CHART_SAMPLE_COUNT = 500;
const DURATION_SECONDS = 5;

const MIN_Y = 0;
const MAX_Y = 5;

function redrawSvgExpSinePolyline(){
  const svgWidth = $chartSvg.clientWidth;
  const svgHeight = $chartSvg.clientHeight;
  const viewBox = '0,0,'+svgWidth+','+svgHeight;
  $chartSvg.setAttribute('viewBox',viewBox);
  const polylineSvgPoints = [];
  for(var i = 0;i < CHART_SAMPLE_COUNT;i++){
    var t = i/CHART_SAMPLE_COUNT*DURATION_SECONDS;
    var yva = es0.outValuesAtT(t);
    var y = yva.y;
    var yRate = (y-MIN_Y)/(MAX_Y-MIN_Y);
    var fixedY = (-yRate*0.5+0.5)*svgHeight;
    var fixedT = t*svgWidth/DURATION_SECONDS;
    polylineSvgPoints.push(fixedT+','+fixedY);
  }
  var polylineSvgCmd = polylineSvgPoints.join(' ');
  $expSinePolyline.setAttribute('points',polylineSvgCmd);
}

function redrawSvgTimePosition(t){
    const svgWidth = $chartSvg.clientWidth;

    const tRate = t/DURATION_SECONDS;
    const transform = 'translate('+tRate*svgWidth+' 0)';
    $timePosition.setAttribute('transform',transform);
}

// https://stackoverflow.com/questions/10298658/mouse-position-inside-autoscaled-svg
var pt = $chartSvg.createSVGPoint();
$chartSvg.addEventListener('mousemove',function(e){
    var svgWidth = $chartSvg.clientWidth;
    pt.x = e.clientX;
    pt.y = e.clientY;
    var loc = pt.matrixTransform($chartSvg.getScreenCTM().inverse());
    var t = loc.x/svgWidth*DURATION_SECONDS;
    
    baseMs = t*1000;
    startRealMs = Date.now();
    tick();
});

// Clock

var $0button = document.getElementById('0_button');
var $reverseButton = document.getElementById('reverse_button');
var $pauseButton = document.getElementById('pause_button');
var $playButton = document.getElementById('play_button');
var $time = document.getElementById('time');

var timeScale = 0;
let startRealMs:number|null = null;
var baseMs = null;
var clockIntervalId = -1;

function startClock(newTimeScale){
    if(timeScale !== 0){stopClock();}
    clockIntervalId = window.setInterval(tick,20);
    startRealMs = Date.now();
    timeScale = newTimeScale;
}
function stopClock(){
    var realMs = Date.now();
    var msDelta = realMs-startRealMs;
    baseMs = baseMs+msDelta*timeScale;
    startRealMs = realMs;
    timeScale = 0;
    clearInterval(clockIntervalId);
}
var $tmpOut = <HTMLInputElement>document.getElementById('tmp_out');

function tick(){
    var realMs = Date.now();
    var msDelta = realMs-startRealMs;
    var fixedDate = baseMs+msDelta*timeScale;
    var t = fixedDate/1000;
    $time.innerText = t+'';

    var yva = es0.outValuesAtT(t);
    var y = yva.y;
    var yRate = (y-MIN_Y)/(MAX_Y-MIN_Y);
    $tmpOut.value = yRate*10000+'';

    var v = yva.v;
    var a = yva.a;
    $valueY.innerText = y+'';
    $valueV.innerText = v+'';
    $valueA.innerText = a+'';

    redrawSvgTimePosition(t);
}

$0button.addEventListener('mousedown',function(){
    baseMs = 0;
    startRealMs = Date.now();
    tick();
});
$playButton.addEventListener('mousedown',function(){
    startClock(1);
    tick();
});
$reverseButton.addEventListener('mousedown',function(){
    startClock(-1);
    tick();
});
$pauseButton.addEventListener('mousedown',function(){
    stopClock();
    tick();
});

var $inputMValue = <HTMLInputElement>document.getElementById('input_m_value');
var $inputKValue = <HTMLInputElement>document.getElementById('input_k_value');
var $inputBValue = <HTMLInputElement>document.getElementById('input_b_value');

var $mValue = document.getElementById('m_value');
var $kValue = document.getElementById('k_value');
var $bValue = document.getElementById('b_value');
var $valueY = document.getElementById('value_y');
var $valueV = document.getElementById('value_v');
var $valueA = document.getElementById('value_a');

function generateOmegaGamma(){
  var m = Number($inputMValue.value);
  var k = Number($inputKValue.value);
  var b = Number($inputBValue.value);

  es0.generateOmegaGamma(m,k,b,0);

  $inputGamma.innerText = es0.gmm+'';
  $inputOmega.innerText = es0.omega+'';
  $inputROmega.innerText = es0.romega+'';
  $mValue.innerText = m+'';
  $kValue.innerText = k+'';
  $bValue.innerText = b+'';

  regenerateTimetable();
}

$inputMValue.addEventListener('input',generateOmegaGamma);
$inputKValue.addEventListener('input',generateOmegaGamma);
$inputBValue.addEventListener('input',generateOmegaGamma);
generateOmegaGamma();
