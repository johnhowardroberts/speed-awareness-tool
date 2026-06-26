/**
 * Speed Awareness Educational Tool
 * 
 * MATHS LOGIC:
 * ============
 * 
 * 1. Journey Distance Calculation:
 *    - User inputs journey TIME at the speed limit (not distance)
 *    - Distance = Speed Limit (mph) × Time (hours)
 *    - Distance = SpeedLimit × (JourneyMinutes / 60)
 * 
 * 2. Time at New Speed:
 *    - Time (hours) = Distance / New Speed
 *    - Time (minutes) = (Distance / NewSpeed) × 60
 * 
 * 3. Time Saved:
 *    - TimeSaved = OriginalTime - NewTime
 *    - TimeSaved = JourneyMinutes - (Distance / NewSpeed × 60)
 * 
 * EXAMPLE:
 * --------
 * Journey: 30 minutes at 70 mph limit
 * Distance = 70 × (30/60) = 35 miles
 * 
 * At 80 mph:
 * New Time = 35 / 80 × 60 = 26.25 minutes
 * Time Saved = 30 - 26.25 = 3.75 minutes (3 mins 45 secs)
 * 
 * KEY INSIGHT:
 * The relationship is NOT linear. The faster you go, the LESS additional
 * time you save per mph increase. This is because time = distance/speed,
 * which is a reciprocal (1/x) relationship.
 */

class SpeedAwareness {
    constructor() {
        // Configuration
        this.minSpeed = 0;
        this.maxSpeed = 120;
        this.currentSpeed = 70;
        this.speedLimit = 70;
        this.journeyMinutes = 30;
        
        // Speedometer angles (in degrees)
        // 0 mph at -135° (bottom left), max speed at -45° (bottom right)
        // This gives us a 270° sweep
        this.startAngle = -225; // degrees
        this.endAngle = 45;     // degrees
        this.sweepAngle = 270;  // total sweep
        
        // DOM Elements
        this.svg = document.getElementById('speedometer');
        this.needleGroup = document.getElementById('needle-group');
        this.needle = document.getElementById('needle');
        this.speedDisplay = document.getElementById('speed-display');
        this.journeyInput = document.getElementById('journey-time');
        this.speedLimitSelect = document.getElementById('speed-limit');
        
        // Results elements
        this.timeSavedEl = document.getElementById('time-saved');
        this.speedOverEl = document.getElementById('speed-over');
        this.riskIncreaseEl = document.getElementById('risk-increase');
        this.distanceEl = document.getElementById('journey-distance');
        this.mathsContent = document.getElementById('maths-content');
        this.warningMessage = document.getElementById('warning-message');
        
        // Dragging state
        this.isDragging = false;
        this.centerX = 200;
        this.centerY = 200;
        
        this.init();
    }
    
    init() {
        this.generateTickMarks();
        this.setupEventListeners();
        this.updateFromInputs();
        this.setSpeed(this.speedLimit);
        this.showRandomFact();
    }
    
    generateTickMarks() {
        const tickMarksGroup = document.getElementById('tick-marks');
        const speedNumbersGroup = document.getElementById('speed-numbers');
        
        // Clear existing
        tickMarksGroup.innerHTML = '';
        speedNumbersGroup.innerHTML = '';
        
        // Generate tick marks every 10 mph, with smaller ticks every 5 mph
        for (let speed = 0; speed <= this.maxSpeed; speed += 5) {
            const angle = this.speedToAngle(speed);
            const isMajor = speed % 10 === 0;
            
            const innerRadius = isMajor ? 140 : 150;
            const outerRadius = 160;
            
            const x1 = this.centerX + innerRadius * Math.cos(this.degToRad(angle));
            const y1 = this.centerY + innerRadius * Math.sin(this.degToRad(angle));
            const x2 = this.centerX + outerRadius * Math.cos(this.degToRad(angle));
            const y2 = this.centerY + outerRadius * Math.sin(this.degToRad(angle));
            
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('stroke', isMajor ? '#fff' : '#666');
            line.setAttribute('stroke-width', isMajor ? 2 : 1);
            tickMarksGroup.appendChild(line);
            
            // Add number for major ticks
            if (isMajor && speed <= 120) {
                const textRadius = 120;
                const textX = this.centerX + textRadius * Math.cos(this.degToRad(angle));
                const textY = this.centerY + textRadius * Math.sin(this.degToRad(angle));
                
                const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('x', textX);
                text.setAttribute('y', textY + 5);
                text.setAttribute('text-anchor', 'middle');
                text.setAttribute('fill', '#fff');
                text.setAttribute('font-size', '14');
                text.setAttribute('font-weight', '500');
                text.textContent = speed;
                speedNumbersGroup.appendChild(text);
            }
        }
    }
    
    setupEventListeners() {
        // Needle dragging
        this.needleGroup.addEventListener('mousedown', (e) => this.startDrag(e));
        document.addEventListener('mousemove', (e) => this.drag(e));
        document.addEventListener('mouseup', () => this.endDrag());
        
        // Touch support
        this.needleGroup.addEventListener('touchstart', (e) => this.startDrag(e));
        document.addEventListener('touchmove', (e) => this.drag(e));
        document.addEventListener('touchend', () => this.endDrag());
        
        // Click on speedometer to set speed
        this.svg.addEventListener('click', (e) => this.handleClick(e));
        
        // Input changes
        this.journeyInput.addEventListener('input', () => this.updateFromInputs());
        this.speedLimitSelect.addEventListener('change', () => this.updateFromInputs());
    }
    
    startDrag(e) {
        e.preventDefault();
        this.isDragging = true;
        this.needleGroup.style.cursor = 'grabbing';
    }
    
    drag(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        
        const point = this.getEventPoint(e);
        const angle = this.getAngleFromPoint(point);
        const speed = this.angleToSpeed(angle);
        
        this.setSpeed(speed);
    }
    
    endDrag() {
        this.isDragging = false;
        this.needleGroup.style.cursor = 'grab';
    }
    
    handleClick(e) {
        if (e.target.closest('#needle-group')) return;
        
        const point = this.getEventPoint(e);
        const angle = this.getAngleFromPoint(point);
        const speed = this.angleToSpeed(angle);
        
        this.setSpeed(speed);
    }
    
    getEventPoint(e) {
        const rect = this.svg.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        // Convert to SVG coordinates
        const scaleX = 400 / rect.width;
        const scaleY = 280 / rect.height;
        
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }
    
    getAngleFromPoint(point) {
        const dx = point.x - this.centerX;
        const dy = point.y - this.centerY;
        return Math.atan2(dy, dx) * (180 / Math.PI);
    }
    
    speedToAngle(speed) {
        // Map speed (0 to maxSpeed) to angle (startAngle to endAngle)
        const ratio = speed / this.maxSpeed;
        return this.startAngle + ratio * this.sweepAngle;
    }
    
    angleToSpeed(angle) {
        // Normalize angle to our range
        let normalizedAngle = angle;
        
        // Handle wrap-around
        if (normalizedAngle > 90) normalizedAngle -= 360;
        
        // Clamp to valid range
        normalizedAngle = Math.max(this.startAngle, Math.min(this.endAngle, normalizedAngle));
        
        // Map angle to speed
        const ratio = (normalizedAngle - this.startAngle) / this.sweepAngle;
        return Math.round(ratio * this.maxSpeed);
    }
    
    degToRad(deg) {
        return deg * (Math.PI / 180);
    }
    
    setSpeed(speed) {
        // Clamp speed
        speed = Math.max(this.minSpeed, Math.min(this.maxSpeed, speed));
        this.currentSpeed = speed;
        
        // Update needle rotation
        const angle = this.speedToAngle(speed);
        this.needleGroup.style.transform = `rotate(${angle + 90}deg)`;
        this.needleGroup.style.transformOrigin = '200px 200px';
        
        // Update display
        this.speedDisplay.textContent = speed;
        
        // Update zones
        this.updateZones();
        
        // Calculate and display results
        this.calculateResults();
    }
    
    updateFromInputs() {
        this.journeyMinutes = parseInt(this.journeyInput.value) || 30;
        this.speedLimit = parseInt(this.speedLimitSelect.value);
        
        // Update speed limit line
        this.updateSpeedLimitLine();
        
        // Update zones
        this.updateZones();
        
        // Recalculate distance
        const distance = this.calculateDistance();
        this.distanceEl.textContent = `${distance.toFixed(1)} miles`;
        
        // Recalculate results
        this.calculateResults();
    }
    
    updateSpeedLimitLine() {
        const limitLine = document.getElementById('limit-line');
        const angle = this.speedToAngle(this.speedLimit);
        const rad = this.degToRad(angle);
        
        const x2 = this.centerX + 165 * Math.cos(rad);
        const y2 = this.centerY + 165 * Math.sin(rad);
        
        limitLine.setAttribute('x2', x2);
        limitLine.setAttribute('y2', y2);
    }
    
    updateZones() {
        const safeZone = document.getElementById('safe-zone');
        const dangerZone = document.getElementById('danger-zone');
        
        const radius = 170;
        const startAngleRad = this.degToRad(this.startAngle);
        const limitAngle = this.speedToAngle(this.speedLimit);
        const limitAngleRad = this.degToRad(limitAngle);
        const endAngleRad = this.degToRad(this.endAngle);
        
        // Safe zone: 0 to speed limit
        const safeStartX = this.centerX + radius * Math.cos(startAngleRad);
        const safeStartY = this.centerY + radius * Math.sin(startAngleRad);
        const safeEndX = this.centerX + radius * Math.cos(limitAngleRad);
        const safeEndY = this.centerY + radius * Math.sin(limitAngleRad);
        
        // Calculate the angular span in degrees
        const safeSpanDegrees = limitAngle - this.startAngle;
        const safeLargeArc = safeSpanDegrees > 180 ? 1 : 0;
        
        // SVG arc: large-arc-flag (0=small, 1=large), sweep-flag (0=ccw, 1=cw)
        // Our speedometer angles increase clockwise in SVG coords
        // Safe zone should be the inner arc (sweep = 0 for counter-clockwise path)
        safeZone.setAttribute('d', 
            `M ${safeStartX} ${safeStartY} A ${radius} ${radius} 0 ${safeLargeArc} 0 ${safeEndX} ${safeEndY}`
        );
        
        // Danger zone: speed limit to max
        const dangerStartX = safeEndX;
        const dangerStartY = safeEndY;
        const dangerEndX = this.centerX + radius * Math.cos(endAngleRad);
        const dangerEndY = this.centerY + radius * Math.sin(endAngleRad);
        
        // Calculate the angular span in degrees
        const dangerSpanDegrees = this.endAngle - limitAngle;
        const dangerLargeArc = dangerSpanDegrees > 180 ? 1 : 0;
        
        dangerZone.setAttribute('d',
            `M ${dangerStartX} ${dangerStartY} A ${radius} ${radius} 0 ${dangerLargeArc} 0 ${dangerEndX} ${dangerEndY}`
        );
    }
    
    calculateDistance() {
        // Distance = Speed × Time
        // Distance (miles) = Speed (mph) × Time (hours)
        return this.speedLimit * (this.journeyMinutes / 60);
    }
    
    calculateResults() {
        const distance = this.calculateDistance();
        const speedOver = this.currentSpeed - this.speedLimit;
        
        // Calculate time at current speed
        // Time (minutes) = (Distance / Speed) × 60
        let newTime, timeSaved;
        
        if (this.currentSpeed > 0) {
            newTime = (distance / this.currentSpeed) * 60;
            timeSaved = this.journeyMinutes - newTime;
        } else {
            newTime = Infinity;
            timeSaved = 0;
        }
        
        // Format time saved as minutes:seconds
        const absSaved = Math.abs(timeSaved);
        const savedMinutes = Math.floor(absSaved);
        const savedSeconds = Math.round((absSaved - savedMinutes) * 60);
        const sign = timeSaved >= 0 ? '' : '+';
        this.timeSavedEl.textContent = `${sign}${savedMinutes}:${savedSeconds.toString().padStart(2, '0')}`;
        
        // Update speed over display
        const speedOverCard = this.speedOverEl.closest('.result-card');
        if (speedOver <= 0) {
            this.speedOverEl.textContent = speedOver === 0 ? '0' : speedOver;
            speedOverCard.classList.add('safe');
            speedOverCard.classList.remove('danger');
        } else {
            this.speedOverEl.textContent = `+${speedOver}`;
            speedOverCard.classList.remove('safe');
            speedOverCard.classList.add('danger');
        }
        
        // Calculate crash risk increase
        // Research shows crash risk roughly doubles for every 5mph over the limit
        // This is an approximation based on various road safety studies
        const riskCard = this.riskIncreaseEl.closest('.result-card');
        let riskIncrease;
        if (speedOver <= 0) {
            riskIncrease = 0;
            riskCard.classList.add('safe');
        } else {
            // Exponential risk model: risk ≈ 2^(speedOver/5) - 1
            // At +5mph: 100% increase (2x risk)
            // At +10mph: 300% increase (4x risk)
            // At +15mph: 700% increase (8x risk)
            riskIncrease = Math.round((Math.pow(2, speedOver / 5) - 1) * 100);
            riskCard.classList.remove('safe');
        }
        this.riskIncreaseEl.textContent = `${riskIncrease}%`;
        
        // Show warning message if speeding
        if (speedOver > 0) {
            this.warningMessage.classList.add('visible');
        } else {
            this.warningMessage.classList.remove('visible');
        }
        
        // Update maths explanation
        this.updateMathsExplanation(distance, newTime, timeSaved);
    }
    
    updateMathsExplanation(distance, newTime, timeSaved) {
        const html = `
            <p><strong>Step 1:</strong> Calculate journey distance</p>
            <div class="formula">Distance = ${this.speedLimit} mph × (${this.journeyMinutes} min ÷ 60)</div>
            <div class="formula">Distance = ${distance.toFixed(2)} miles</div>
            
            <p><strong>Step 2:</strong> Calculate time at your speed</p>
            <div class="formula">Time = ${distance.toFixed(2)} miles ÷ ${this.currentSpeed} mph × 60</div>
            <div class="formula">Time = ${newTime === Infinity ? '∞' : newTime.toFixed(2)} minutes</div>
            
            <p><strong>Step 3:</strong> Calculate time ${timeSaved >= 0 ? 'saved' : 'lost'}</p>
            <div class="formula">Time ${timeSaved >= 0 ? 'Saved' : 'Lost'} = ${this.journeyMinutes} - ${newTime === Infinity ? '∞' : newTime.toFixed(2)}</div>
            <div class="formula">Time ${timeSaved >= 0 ? 'Saved' : 'Lost'} = ${Math.abs(timeSaved).toFixed(2)} minutes</div>
        `;
        
        this.mathsContent.innerHTML = html;
    }
    
    showRandomFact() {
        const facts = [
            "At 35mph, you're twice as likely to kill a pedestrian compared to 30mph.",
            "Speeding is a factor in about 1 in 4 road deaths in the UK.",
            "A car travelling at 35mph needs an extra 21 feet to stop compared to 30mph.",
            "The faster you drive, the less time you have to react to hazards.",
            "Kinetic energy increases with the SQUARE of speed - at 40mph you have 78% more energy than at 30mph.",
            "A 10mph speed increase on a 10-mile journey saves just 2 minutes.",
            "Insurance premiums can increase by 40% after a speeding conviction.",
            "Speed limits exist because roads are designed with them in mind.",
            "New drivers are most at risk - 1 in 5 crash within their first year.",
            "At 70mph, you travel 31 metres every second - the length of 3 buses."
        ];
        
        const factEl = document.getElementById('random-fact');
        factEl.textContent = facts[Math.floor(Math.random() * facts.length)];
        
        // Rotate facts every 10 seconds
        setInterval(() => {
            factEl.textContent = facts[Math.floor(Math.random() * facts.length)];
        }, 10000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SpeedAwareness();
});
