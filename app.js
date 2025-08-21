// Clinical Ventilator Decision Support Application - Fixed Version
class ClinicalVentilatorApp {
    constructor() {
        this.currentPatient = null;
        this.currentParameters = {};
        this.latestAbg = null;
        this.activeAlerts = [];
        this.recommendations = [];
        
        // Clinical thresholds and protocols
        this.initializeClinicalData();
    }

    initializeClinicalData() {
        // Safety thresholds
        this.safetyThresholds = {
            critical: {
                plateauPressure: 30,
                drivingPressure: 15,
                autoPeep: 5,
                pH: { min: 7.20, max: 7.60 },
                pO2: { min: 50 }
            },
            warning: {
                vtPerKg: 8,
                leakPercentage: 15,
                fio2: 60,
                compliance: 30
            }
        };

        // ABG interpretation protocols
        this.abgProtocols = {
            respiratoryAcidosis: [
                { parameter: "Respiratory Rate", action: "Increase by 2-4 bpm", monitoring: "Watch for auto-PEEP" },
                { parameter: "Tidal Volume", action: "Increase by 50-100 mL", monitoring: "Keep VT ≤8 mL/kg PBW" },
                { parameter: "Inspiratory Flow", action: "Increase if VCV mode", monitoring: "Reduce I:E ratio" }
            ],
            respiratoryAlkalosis: [
                { parameter: "Respiratory Rate", action: "Decrease by 2-4 bpm", monitoring: "Ensure adequate ventilation" },
                { parameter: "Tidal Volume", action: "Decrease by 50-100 mL", monitoring: "Maintain ≥4 mL/kg PBW" }
            ],
            hypoxemia: [
                { parameter: "FiO2", action: "Increase by 10-20%", monitoring: "Target SpO2 88-95%" },
                { parameter: "PEEP", action: "Increase by 2-5 cmH2O", monitoring: "Watch hemodynamics" },
                { parameter: "Recruitment", action: "Consider recruitment maneuver", monitoring: "BP and compliance" }
            ]
        };

        // Troubleshooting scenarios
        this.troubleshootingScenarios = [
            {
                condition: "High plateau pressure with normal PIP",
                likely_cause: "Decreased lung compliance (ARDS, pneumonia, pulmonary edema)",
                interventions: [
                    "Reduce tidal volume to 6 mL/kg PBW",
                    "Optimize PEEP with PEEP titration",
                    "Consider pressure control mode",
                    "Evaluate for pneumothorax"
                ]
            },
            {
                condition: "High PIP with normal plateau pressure",
                likely_cause: "Increased airway resistance (bronchospasm, secretions, kinked ETT)",
                interventions: [
                    "Suction airway thoroughly",
                    "Check ETT position and patency",
                    "Administer bronchodilators",
                    "Consider tube exchange if obstructed"
                ]
            },
            {
                condition: "Auto-PEEP >5 cmH2O",
                likely_cause: "Air trapping (COPD, asthma, high respiratory rate)",
                interventions: [
                    "Decrease respiratory rate",
                    "Increase expiratory time",
                    "Reduce tidal volume if possible",
                    "Bronchodilator therapy"
                ]
            }
        ];
    }

    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupApplication());
        } else {
            this.setupApplication();
        }
    }

    setupApplication() {
        console.log('Initializing Clinical Ventilator Decision Support...');
        
        // Setup with delay to ensure DOM is ready
        setTimeout(() => {
            this.setupTabs();
            this.setupEventListeners();
            this.updateDisplay();
            console.log('Application ready for clinical use');
        }, 100);
    }

    setupTabs() {
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabContents = document.querySelectorAll('.tab-content');

        console.log('Setting up tabs:', tabButtons.length, 'buttons found');

        // Remove existing listeners and add fresh ones
        tabButtons.forEach((button, index) => {
            // Clone to remove existing listeners
            const newButton = button.cloneNode(true);
            button.parentNode.replaceChild(newButton, button);
        });

        // Re-select and setup fresh event listeners
        const freshButtons = document.querySelectorAll('.tab-button');
        freshButtons.forEach((button) => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const targetTab = button.getAttribute('data-tab');
                console.log('Tab clicked:', targetTab);
                
                // Update button states
                freshButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                
                // Update content visibility
                tabContents.forEach(content => content.classList.remove('active'));
                
                const targetContent = document.getElementById(targetTab);
                if (targetContent) {
                    targetContent.classList.add('active');
                    console.log('Successfully switched to tab:', targetTab);
                } else {
                    console.error('Tab content not found:', targetTab);
                }
            });
        });
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');

        // Patient setup - use fresh event listener approach
        this.setupFreshListener('setupPatient', () => this.setupPatient());
        
        // Main analysis button
        this.setupFreshListener('analyzeParametersBtn', () => this.analyzeCurrentParameters());
        
        // ABG analysis
        this.setupFreshListener('analyzeAbgBtn', () => this.analyzeAbg());
        this.setupFreshListener('clearAbgBtn', () => this.clearAbgData());
        
        // Weaning assessment
        this.setupFreshListener('assessWeaningBtn', () => this.assessWeaning());
        
        // Quick calculators
        this.setupFreshListener('calcPBWBtn', () => this.calculatePBW());
        this.setupFreshListener('calcRSBIBtn', () => this.calculateRSBI());
        this.setupFreshListener('calcAAGradBtn', () => this.calculateAAGradient());
        this.setupFreshListener('calcOIBtn', () => this.calculateOI());
        
        // Emergency and utility functions
        this.setupFreshListener('emergencyBtn', () => this.showEmergencyModal());
        this.setupFreshListener('clearAllBtn', () => this.clearAllData());
        this.setupFreshListener('exportBtn', () => this.exportReport());
        
        // Modal controls
        this.setupModalControls();

        console.log('Event listeners setup complete');
    }

    setupFreshListener(elementId, callback) {
        const element = document.getElementById(elementId);
        if (element) {
            // Clone to remove existing listeners
            const newElement = element.cloneNode(true);
            element.parentNode.replaceChild(newElement, element);
            
            // Add fresh listener
            const freshElement = document.getElementById(elementId);
            if (freshElement) {
                freshElement.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    callback();
                });
            }
        }
    }

    setupPatient() {
        console.log('Setting up patient...');
        
        const name = document.getElementById('patientName')?.value?.trim();
        const height = parseFloat(document.getElementById('patientHeight')?.value);
        const sex = document.getElementById('patientSex')?.value;
        const diagnosis = document.getElementById('diagnosis')?.value;

        console.log('Patient data:', { name, height, sex, diagnosis });

        if (!name || !height || !sex || !diagnosis) {
            this.showAlert('Please complete all patient information fields', 'warning');
            return;
        }

        if (height < 120 || height > 220) {
            this.showAlert('Please enter a valid height (120-220 cm)', 'error');
            return;
        }

        // Calculate PBW
        const pbw = this.calculatePredictedBodyWeight(height, sex);
        
        this.currentPatient = {
            name,
            height,
            sex,
            diagnosis,
            pbw,
            timestamp: new Date()
        };

        console.log('Patient created:', this.currentPatient);

        this.updatePatientDisplay();
        this.showAlert('Patient setup complete - ready for parameter input', 'success');
    }

    calculatePredictedBodyWeight(height, sex) {
        if (sex === 'Female') {
            return 45.5 + 0.91 * (height - 152.4);
        } else {
            return 50 + 0.91 * (height - 152.4);
        }
    }

    updatePatientDisplay() {
        const statusElement = document.getElementById('currentPatientInfo');
        const summaryElement = document.getElementById('patientSummary');
        const pbwElement = document.getElementById('calculatedPBW');

        console.log('Updating patient display for:', this.currentPatient);

        if (this.currentPatient) {
            if (statusElement) {
                statusElement.innerHTML = `
                    <span class="status status--success">${this.currentPatient.name}</span>
                    <span class="text-secondary">${this.currentPatient.diagnosis}</span>
                `;
            }
            
            if (pbwElement) {
                pbwElement.textContent = `${this.currentPatient.pbw.toFixed(1)} kg`;
            }
            
            if (summaryElement) {
                summaryElement.style.display = 'block';
            }
        }
    }

    analyzeCurrentParameters() {
        console.log('Analyzing current parameters...');
        
        if (!this.currentPatient) {
            this.showAlert('Please setup patient information first', 'warning');
            return;
        }

        // Collect all parameters
        this.currentParameters = this.collectAllParameters();
        console.log('Collected parameters:', this.currentParameters);
        
        // Perform comprehensive analysis
        this.performSafetyAnalysis();
        this.calculateDerivedParameters();
        this.generateRecommendations();
        this.generateTroubleshootingSuggestions();
        
        // Switch to analysis tab
        const analysisTab = document.querySelector('[data-tab="analysis"]');
        if (analysisTab) {
            analysisTab.click();
        }
        
        this.showAlert('Parameter analysis complete - check Analysis tab', 'success');
    }

    collectAllParameters() {
        const parameters = {};
        
        // Helper function to safely get values
        const getValue = (id) => {
            const element = document.getElementById(id);
            if (!element) return null;
            
            if (element.type === 'number') {
                const val = parseFloat(element.value);
                return isNaN(val) ? null : val;
            }
            return element.value || null;
        };
        
        // Ventilator settings
        parameters.mode = getValue('ventMode');
        parameters.setTidalVolume = getValue('setTidalVolume');
        parameters.setRespiratoryRate = getValue('setRespiratoryRate');
        parameters.setPeep = getValue('setPeep');
        parameters.setFio2 = getValue('setFio2');
        parameters.setInspPressure = getValue('setInspPressure');
        parameters.setInspTime = getValue('setInspTime');
        parameters.setInspFlow = getValue('setInspFlow');
        
        // Measured parameters
        parameters.measuredTidalVolume = getValue('measuredTidalVolume');
        parameters.measuredRate = getValue('measuredRate');
        parameters.peakPressure = getValue('peakPressure');
        parameters.plateauPressure = getValue('plateauPressure');
        parameters.meanPressure = getValue('meanPressure');
        parameters.autoPeep = getValue('autoPeep');
        parameters.minuteVentilation = getValue('minuteVentilation');
        parameters.leakPercentage = getValue('leakPercentage');
        parameters.compliance = getValue('compliance');
        parameters.resistance = getValue('resistance');
        
        // Physiology
        parameters.spo2 = getValue('spo2');
        parameters.heartRate = getValue('heartRate');
        parameters.systolicBp = getValue('systolicBp');
        parameters.diastolicBp = getValue('diastolicBp');
        parameters.temperature = getValue('temperature');
        
        return parameters;
    }

    performSafetyAnalysis() {
        console.log('Performing safety analysis...');
        
        this.activeAlerts = [];
        const params = this.currentParameters;
        const thresholds = this.safetyThresholds;

        // Critical alerts
        if (params.plateauPressure && params.plateauPressure > thresholds.critical.plateauPressure) {
            this.activeAlerts.push({
                type: 'critical',
                title: 'CRITICAL: High Plateau Pressure',
                message: `Plateau pressure is ${params.plateauPressure} cmH2O (>30 cmH2O)`,
                action: 'Reduce tidal volume immediately or switch to pressure control mode'
            });
        }

        if (params.autoPeep && params.autoPeep > thresholds.critical.autoPeep) {
            this.activeAlerts.push({
                type: 'critical',
                title: 'CRITICAL: High Auto-PEEP',
                message: `Auto-PEEP is ${params.autoPeep} cmH2O (>5 cmH2O)`,
                action: 'Reduce respiratory rate and increase expiratory time'
            });
        }

        // Warning alerts
        if (this.currentPatient && params.measuredTidalVolume) {
            const vtPerKg = params.measuredTidalVolume / this.currentPatient.pbw;
            if (vtPerKg > thresholds.warning.vtPerKg) {
                this.activeAlerts.push({
                    type: 'warning',
                    title: 'WARNING: High Tidal Volume',
                    message: `VT is ${vtPerKg.toFixed(1)} mL/kg PBW (>8 mL/kg)`,
                    action: 'Consider reducing tidal volume for lung protection'
                });
            }
        }

        if (params.leakPercentage && params.leakPercentage > thresholds.warning.leakPercentage) {
            this.activeAlerts.push({
                type: 'warning',
                title: 'WARNING: High Circuit Leak',
                message: `Circuit leak is ${params.leakPercentage}% (>15%)`,
                action: 'Check circuit connections and ETT cuff pressure'
            });
        }

        if (params.setFio2 && params.setFio2 > thresholds.warning.fio2) {
            this.activeAlerts.push({
                type: 'warning',
                title: 'WARNING: High FiO2',
                message: `FiO2 is ${params.setFio2}% (>60%)`,
                action: 'Consider optimizing PEEP to reduce FiO2 requirement'
            });
        }

        // Normal status
        if (this.activeAlerts.length === 0) {
            this.activeAlerts.push({
                type: 'normal',
                title: 'All Parameters Within Safe Limits',
                message: 'Current ventilator parameters appear safe based on entered values',
                action: 'Continue current management and monitor patient closely'
            });
        }

        console.log('Safety alerts generated:', this.activeAlerts);
        this.updateSafetyAlertsDisplay();
    }

    calculateDerivedParameters() {
        console.log('Calculating derived parameters...');
        
        const params = this.currentParameters;
        
        // Driving pressure
        if (params.plateauPressure && params.setPeep) {
            params.drivingPressure = params.plateauPressure - params.setPeep;
        }

        // VT/PBW ratio
        if (this.currentPatient && params.measuredTidalVolume) {
            params.vtPbwRatio = params.measuredTidalVolume / this.currentPatient.pbw;
        }

        // I:E ratio
        if (params.setInspTime && params.setRespiratoryRate) {
            const totalCycleTime = 60 / params.setRespiratoryRate;
            const expTime = totalCycleTime - params.setInspTime;
            if (expTime > 0) {
                params.ieRatio = `1:${(expTime / params.setInspTime).toFixed(1)}`;
            }
        }

        // Dynamic compliance
        if (params.measuredTidalVolume && params.peakPressure && params.setPeep) {
            const pressureDiff = params.peakPressure - params.setPeep;
            if (pressureDiff > 0) {
                params.dynamicCompliance = params.measuredTidalVolume / pressureDiff;
            }
        }

        console.log('Derived parameters calculated:', {
            drivingPressure: params.drivingPressure,
            vtPbwRatio: params.vtPbwRatio,
            ieRatio: params.ieRatio,
            dynamicCompliance: params.dynamicCompliance
        });

        this.updateCalculatedParametersDisplay();
    }

    updateSafetyAlertsDisplay() {
        const container = document.getElementById('safetyAlerts');
        if (!container) return;

        let html = '';
        this.activeAlerts.forEach(alert => {
            html += `
                <div class="safety-alert ${alert.type}">
                    <div class="alert-title">${alert.title}</div>
                    <div class="alert-message">${alert.message}</div>
                    ${alert.action ? `<div class="alert-message"><strong>Action:</strong> ${alert.action}</div>` : ''}
                </div>
            `;
        });

        container.innerHTML = html;
    }

    updateCalculatedParametersDisplay() {
        const params = this.currentParameters;
        
        const updateElement = (id, value) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value || '--';
            }
        };
        
        updateElement('calcDrivingPressure', params.drivingPressure ? params.drivingPressure.toFixed(1) : null);
        updateElement('calcVTPBW', params.vtPbwRatio ? params.vtPbwRatio.toFixed(1) : null);
        updateElement('calcIERatio', params.ieRatio);
        updateElement('calcDynamicCompliance', params.dynamicCompliance ? Math.round(params.dynamicCompliance) : null);
    }

    generateRecommendations() {
        console.log('Generating recommendations...');
        
        this.recommendations = [];
        const params = this.currentParameters;
        const diagnosis = this.currentPatient?.diagnosis;

        // Driving pressure recommendations
        if (params.drivingPressure && params.drivingPressure > 15) {
            this.recommendations.push({
                priority: 'HIGH',
                title: 'Optimize Driving Pressure',
                description: `Current driving pressure is ${params.drivingPressure.toFixed(1)} cmH2O. Target <15 cmH2O for better outcomes.`,
                actions: [
                    'Perform PEEP titration to find optimal PEEP',
                    'Reduce tidal volume if >6 mL/kg PBW',
                    'Consider pressure control mode'
                ],
                monitoring: 'Monitor oxygenation and hemodynamics with PEEP changes'
            });
        }

        // VT/PBW recommendations
        if (params.vtPbwRatio && params.vtPbwRatio > 8) {
            this.recommendations.push({
                priority: 'HIGH',
                title: 'Reduce Tidal Volume',
                description: `Current VT is ${params.vtPbwRatio.toFixed(1)} mL/kg PBW. Lung protective ventilation recommends 4-8 mL/kg.`,
                actions: [
                    `Reduce VT to ${Math.round(this.currentPatient.pbw * 6)} mL (6 mL/kg PBW)`,
                    'Increase respiratory rate by 2-4 bpm if needed for CO2 clearance',
                    'Monitor pH and PaCO2 closely'
                ],
                monitoring: 'Watch for respiratory acidosis; may need rate adjustment'
            });
        }

        // Auto-PEEP recommendations
        if (params.autoPeep && params.autoPeep > 2) {
            this.recommendations.push({
                priority: 'MEDIUM',
                title: 'Address Auto-PEEP',
                description: `Auto-PEEP is ${params.autoPeep} cmH2O. This can cause hemodynamic compromise.`,
                actions: [
                    'Decrease respiratory rate by 2-4 bpm',
                    'Increase inspiratory flow (if VCV mode)',
                    'Consider bronchodilator therapy',
                    'Ensure adequate expiratory time'
                ],
                monitoring: 'Monitor hemodynamics and ventilation adequacy'
            });
        }

        // FiO2 recommendations
        if (params.setFio2 && params.setFio2 > 60) {
            this.recommendations.push({
                priority: 'MEDIUM',
                title: 'Optimize Oxygenation Strategy',
                description: `FiO2 is ${params.setFio2}%. High FiO2 >60% increases risk of oxygen toxicity.`,
                actions: [
                    'Optimize PEEP to improve V/Q matching',
                    'Consider recruitment maneuvers',
                    'Evaluate for shunt vs V/Q mismatch',
                    'Target lowest effective FiO2'
                ],
                monitoring: 'Monitor SpO2, ABG, and signs of oxygen toxicity'
            });
        }

        // Diagnosis-specific recommendations
        if (diagnosis === 'ARDS') {
            this.recommendations.push({
                priority: 'MEDIUM',
                title: 'ARDS-Specific Management',
                description: 'Optimize ventilation strategy for ARDS management.',
                actions: [
                    'Maintain plateau pressure <30 cmH2O',
                    'Target driving pressure <15 cmH2O',
                    'Consider prone positioning if P/F <150',
                    'PEEP titration based on compliance or P/F ratio'
                ],
                monitoring: 'Daily assessment of ARDS severity and weaning readiness'
            });
        }

        if (diagnosis === 'COPD') {
            this.recommendations.push({
                priority: 'MEDIUM',
                title: 'COPD-Specific Management',
                description: 'Optimize ventilation strategy for COPD exacerbation.',
                actions: [
                    'Minimize auto-PEEP with longer expiratory times',
                    'Use higher inspiratory flows to reduce I:E ratio',
                    'Consider PSV mode for patient comfort',
                    'Permissive hypercapnia if pH acceptable'
                ],
                monitoring: 'Monitor auto-PEEP, pH trends, and patient work of breathing'
            });
        }

        console.log('Recommendations generated:', this.recommendations);

        this.updateRecommendationsDisplay();
        this.generateProtocolSteps();
    }

    updateRecommendationsDisplay() {
        const container = document.getElementById('recommendationsList');
        if (!container) return;

        if (this.recommendations.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No specific recommendations at this time. Current parameters appear appropriate.</p></div>';
            return;
        }

        let html = '';
        this.recommendations.forEach(rec => {
            html += `
                <div class="recommendation-item">
                    <div class="recommendation-priority">${rec.priority} PRIORITY</div>
                    <div class="recommendation-title">${rec.title}</div>
                    <div class="recommendation-description">${rec.description}</div>
                    <ul>
                        ${rec.actions.map(action => `<li>${action}</li>`).join('')}
                    </ul>
                    <div class="recommendation-monitoring"><strong>Monitoring:</strong> ${rec.monitoring}</div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    generateProtocolSteps() {
        const container = document.getElementById('protocolSteps');
        if (!container) return;

        if (this.recommendations.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No immediate protocol steps required. Continue current management.</p></div>';
            return;
        }

        let html = '';
        let stepNumber = 1;

        // Generate steps from high priority recommendations first
        const highPriorityRecs = this.recommendations.filter(rec => rec.priority === 'HIGH');
        
        highPriorityRecs.forEach(rec => {
            rec.actions.forEach(action => {
                html += `
                    <div class="protocol-step">
                        <span class="protocol-step-number">${stepNumber}</span>
                        <div class="protocol-step-content">
                            <div class="protocol-step-title">${action}</div>
                            <div class="protocol-step-description">Part of: ${rec.title}</div>
                            <div class="protocol-step-monitoring">Monitor: ${rec.monitoring}</div>
                        </div>
                    </div>
                `;
                stepNumber++;
            });
        });

        if (html === '') {
            html = '<div class="empty-state"><p>No immediate high-priority protocol steps. Review medium-priority recommendations above.</p></div>';
        }

        container.innerHTML = html;
    }

    generateTroubleshootingSuggestions() {
        const container = document.getElementById('troubleshootingContent');
        if (!container) return;

        const params = this.currentParameters;
        let suggestions = [];

        // Check each troubleshooting scenario
        this.troubleshootingScenarios.forEach(scenario => {
            let matches = false;

            if (scenario.condition.includes('High plateau pressure') && 
                params.plateauPressure > 25 && 
                params.peakPressure && 
                (params.peakPressure - params.plateauPressure) < 5) {
                matches = true;
            }

            if (scenario.condition.includes('High PIP') && 
                params.peakPressure > 30 && 
                params.plateauPressure && 
                (params.peakPressure - params.plateauPressure) > 10) {
                matches = true;
            }

            if (scenario.condition.includes('Auto-PEEP') && 
                params.autoPeep > 3) {
                matches = true;
            }

            if (matches) {
                suggestions.push(scenario);
            }
        });

        if (suggestions.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No specific troubleshooting suggestions based on current parameters</p></div>';
            return;
        }

        let html = '';
        suggestions.forEach(suggestion => {
            html += `
                <div class="troubleshooting-suggestion">
                    <div class="troubleshooting-title">${suggestion.condition}</div>
                    <div class="troubleshooting-description"><strong>Likely cause:</strong> ${suggestion.likely_cause}</div>
                    <ul class="troubleshooting-interventions">
                        ${suggestion.interventions.map(intervention => `<li>${intervention}</li>`).join('')}
                    </ul>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    // ABG Analysis Methods
    analyzeAbg() {
        console.log('Analyzing ABG...');
        
        const ph = parseFloat(document.getElementById('abgPH')?.value);
        const pco2 = parseFloat(document.getElementById('abgPCO2')?.value);
        const po2 = parseFloat(document.getElementById('abgPO2')?.value);
        const hco3 = parseFloat(document.getElementById('abgHCO3')?.value);
        const be = parseFloat(document.getElementById('abgBE')?.value);

        console.log('ABG values:', { ph, pco2, po2, hco3, be });

        if (!ph || !pco2 || !po2 || !hco3) {
            this.showAlert('Please enter at least pH, PaCO2, PaO2, and HCO3 values', 'warning');
            return;
        }

        // Validate ranges
        if (ph < 6.8 || ph > 7.8 || pco2 < 15 || pco2 > 100 || po2 < 30 || po2 > 500 || hco3 < 5 || hco3 > 50) {
            this.showAlert('Please check ABG values - some appear outside physiologic ranges', 'warning');
        }

        this.latestAbg = { pH: ph, PaCO2: pco2, PaO2: po2, HCO3: hco3, BE: be, timestamp: new Date() };
        
        const interpretation = this.interpretAbg(this.latestAbg);
        this.displayAbgResults(interpretation);
        
        this.showAlert('ABG analysis complete', 'success');
    }

    interpretAbg(abg) {
        const interpretation = {
            primary: null,
            oxygenation: null,
            calculations: {},
            ventilatorRecommendations: []
        };

        // Primary acid-base disorder
        if (abg.pH < 7.35) {
            if (abg.PaCO2 > 45) {
                interpretation.primary = { type: 'Respiratory Acidosis', severity: abg.pH < 7.30 ? 'Severe' : 'Moderate' };
                interpretation.ventilatorRecommendations = [...this.abgProtocols.respiratoryAcidosis];
            } else if (abg.HCO3 < 22) {
                interpretation.primary = { type: 'Metabolic Acidosis', severity: abg.pH < 7.30 ? 'Severe' : 'Moderate' };
            }
        } else if (abg.pH > 7.45) {
            if (abg.PaCO2 < 35) {
                interpretation.primary = { type: 'Respiratory Alkalosis', severity: 'Moderate' };
                interpretation.ventilatorRecommendations = [...this.abgProtocols.respiratoryAlkalosis];
            } else if (abg.HCO3 > 26) {
                interpretation.primary = { type: 'Metabolic Alkalosis', severity: 'Moderate' };
            }
        } else {
            interpretation.primary = { type: 'Normal pH', severity: 'Normal' };
        }

        // Oxygenation assessment
        if (abg.PaO2 < 60) {
            interpretation.oxygenation = { status: 'Severe Hypoxemia', action: 'Critical' };
            interpretation.ventilatorRecommendations.push(...this.abgProtocols.hypoxemia);
        } else if (abg.PaO2 < 80) {
            interpretation.oxygenation = { status: 'Mild Hypoxemia', action: 'Monitor' };
        } else {
            interpretation.oxygenation = { status: 'Adequate Oxygenation', action: 'Continue' };
        }

        // Calculate P/F ratio if FiO2 available
        if (this.currentParameters?.setFio2) {
            interpretation.calculations.pfRatio = Math.round(abg.PaO2 / (this.currentParameters.setFio2 / 100));
            
            if (interpretation.calculations.pfRatio < 200) {
                interpretation.calculations.ardsStatus = 'Severe ARDS';
            } else if (interpretation.calculations.pfRatio < 300) {
                interpretation.calculations.ardsStatus = 'Moderate ARDS';
            } else if (interpretation.calculations.pfRatio < 400) {
                interpretation.calculations.ardsStatus = 'Mild ARDS';
            } else {
                interpretation.calculations.ardsStatus = 'No ARDS';
            }
        }

        return interpretation;
    }

    displayAbgResults(interpretation) {
        const container = document.getElementById('abgResultsContent');
        if (!container) return;

        let html = `
            <div class="abg-interpretation">
                <div class="abg-disorder-type">${interpretation.primary.type}</div>
                <div class="abg-severity">(${interpretation.primary.severity})</div>
                <p><strong>Oxygenation:</strong> ${interpretation.oxygenation.status}</p>
            </div>
        `;

        if (interpretation.calculations.pfRatio) {
            html += `
                <div class="abg-calculations">
                    <div class="abg-calc-item">
                        <span class="abg-calc-label">P/F Ratio</span>
                        <span class="abg-calc-value">${interpretation.calculations.pfRatio}</span>
                    </div>
                    <div class="abg-calc-item">
                        <span class="abg-calc-label">ARDS Assessment</span>
                        <span class="abg-calc-value">${interpretation.calculations.ardsStatus}</span>
                    </div>
                </div>
            `;
        }

        if (interpretation.ventilatorRecommendations.length > 0) {
            html += `
                <div class="abg-recommendations">
                    <h6>Ventilator Adjustments</h6>
                    <ul class="abg-recommendation-list">
            `;
            
            interpretation.ventilatorRecommendations.forEach(rec => {
                html += `<li><strong>${rec.parameter}:</strong> ${rec.action} <em>(${rec.monitoring})</em></li>`;
            });
            
            html += '</ul></div>';
        }

        container.innerHTML = html;
    }

    clearAbgData() {
        const inputs = ['abgPH', 'abgPCO2', 'abgPO2', 'abgHCO3', 'abgBE'];
        inputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) input.value = '';
        });

        const container = document.getElementById('abgResultsContent');
        if (container) {
            container.innerHTML = '<div class="empty-state"><p>Enter ABG values and click "Analyze ABG" to see interpretation</p></div>';
        }

        this.latestAbg = null;
        this.showAlert('ABG data cleared', 'info');
    }

    // Weaning Assessment
    assessWeaning() {
        const checkboxes = document.querySelectorAll('.weaning-criterion input[type="checkbox"]');
        const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
        const totalCount = checkboxes.length;
        const percentage = Math.round((checkedCount / totalCount) * 100);

        const resultDiv = document.getElementById('weaningResult');
        const scoreSpan = document.getElementById('weaningScore');
        const recommendationDiv = document.getElementById('weaningRecommendation');

        if (resultDiv && scoreSpan && recommendationDiv) {
            scoreSpan.textContent = `${checkedCount}/${totalCount} (${percentage}%)`;
            
            let recommendation = '';
            if (percentage >= 85) {
                recommendation = 'Patient appears ready for weaning trial. Consider spontaneous breathing trial.';
            } else if (percentage >= 70) {
                recommendation = 'Patient may be ready for weaning. Address unmet criteria and reassess.';
            } else {
                recommendation = 'Patient not ready for weaning. Focus on addressing unmet criteria.';
            }
            
            recommendationDiv.textContent = recommendation;
            resultDiv.style.display = 'block';
        }

        this.showAlert(`Weaning assessment complete: ${percentage}% criteria met`, 'info');
    }

    // Quick Calculators
    calculatePBW() {
        if (!this.currentPatient) {
            this.showAlert('Setup patient information first', 'warning');
            return;
        }

        const result = `Predicted Body Weight: ${this.currentPatient.pbw.toFixed(1)} kg (${this.currentPatient.sex} formula)`;
        this.showCalculatorResult(result);
    }

    calculateRSBI() {
        const rate = parseFloat(prompt('Enter spontaneous respiratory rate (breaths per minute):'));
        const vt = parseFloat(prompt('Enter spontaneous tidal volume (mL):'));

        if (rate && vt && rate > 0 && vt > 0) {
            const rsbi = rate / (vt / 1000);
            let interpretation = '';
            if (rsbi < 105) {
                interpretation = 'Likely successful weaning (RSBI <105)';
            } else {
                interpretation = 'Weaning may be difficult (RSBI ≥105)';
            }
            
            const result = `RSBI: ${rsbi.toFixed(1)} breaths/min/L (${interpretation})`;
            this.showCalculatorResult(result);
        } else {
            this.showAlert('Please enter valid positive numbers', 'error');
        }
    }

    calculateAAGradient() {
        if (!this.latestAbg || !this.currentParameters?.setFio2) {
            this.showAlert('Need ABG data and FiO2 setting', 'warning');
            return;
        }

        const fio2 = this.currentParameters.setFio2 / 100;
        const paco2 = this.latestAbg.PaCO2;
        const pao2 = this.latestAbg.PaO2;
        
        // Alveolar gas equation: PAO2 = FiO2(Patm - PH2O) - PaCO2/RQ
        const pAO2 = (fio2 * (760 - 47)) - (paco2 / 0.8);
        const aaGradient = pAO2 - pao2;
        
        let interpretation = '';
        if (aaGradient < 15) {
            interpretation = 'Normal (if on room air)';
        } else if (aaGradient < 50) {
            interpretation = 'Mild impairment';
        } else {
            interpretation = 'Significant impairment';
        }
        
        const result = `A-a Gradient: ${aaGradient.toFixed(1)} mmHg (${interpretation})`;
        this.showCalculatorResult(result);
    }

    calculateOI() {
        if (!this.currentParameters?.meanPressure || !this.currentParameters?.setFio2 || !this.latestAbg) {
            this.showAlert('Need mean airway pressure, FiO2, and ABG data', 'warning');
            return;
        }

        const oi = (this.currentParameters.meanPressure * this.currentParameters.setFio2) / this.latestAbg.PaO2;
        let interpretation = '';
        if (oi < 5) interpretation = 'Mild respiratory failure';
        else if (oi < 15) interpretation = 'Moderate respiratory failure';
        else interpretation = 'Severe respiratory failure';
        
        const result = `Oxygenation Index: ${oi.toFixed(1)} (${interpretation})`;
        this.showCalculatorResult(result);
    }

    showCalculatorResult(result) {
        const container = document.getElementById('calcResults');
        if (container) {
            container.innerHTML = `<div class="calc-result">${result}</div>`;
            container.style.display = 'block';
        }
    }

    // Utility Methods
    setupModalControls() {
        // Emergency modal
        this.setupFreshListener('closeEmergencyModal', () => this.hideModal('emergencyModal'));
        
        const overlay = document.getElementById('emergencyOverlay');
        if (overlay) {
            overlay.addEventListener('click', () => this.hideModal('emergencyModal'));
        }
        
        this.setupFreshListener('acknowledgeEmergency', () => {
            this.hideModal('emergencyModal');
            this.showAlert('Emergency protocol acknowledged', 'info');
        });
    }

    showEmergencyModal() {
        console.log('Showing emergency modal...');
        const modal = document.getElementById('emergencyModal');
        if (modal) {
            modal.classList.remove('hidden');
            console.log('Emergency modal should be visible');
        } else {
            console.error('Emergency modal not found');
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    clearAllData() {
        if (confirm('Clear all patient data and parameters? This cannot be undone.')) {
            console.log('Clearing all data...');
            
            // Clear patient info
            ['patientName', 'patientHeight', 'patientSex', 'diagnosis'].forEach(id => {
                const element = document.getElementById(id);
                if (element) element.value = '';
            });

            // Clear all parameter inputs
            const inputs = document.querySelectorAll('input[type="number"], select');
            inputs.forEach(input => {
                if (input.id !== 'patientHeight' && input.id !== 'patientSex' && input.id !== 'diagnosis') {
                    input.value = '';
                }
            });

            // Clear ABG inputs
            ['abgPH', 'abgPCO2', 'abgPO2', 'abgHCO3', 'abgBE'].forEach(id => {
                const element = document.getElementById(id);
                if (element) element.value = '';
            });

            // Reset state
            this.currentPatient = null;
            this.currentParameters = {};
            this.latestAbg = null;
            this.activeAlerts = [];
            this.recommendations = [];

            // Hide patient summary and clear displays
            const summary = document.getElementById('patientSummary');
            if (summary) summary.style.display = 'none';

            // Clear result displays
            const containers = ['safetyAlerts', 'recommendationsList', 'protocolSteps', 'troubleshootingContent', 'abgResultsContent', 'calcResults'];
            containers.forEach(containerId => {
                const container = document.getElementById(containerId);
                if (container) {
                    container.innerHTML = '<div class="empty-state"><p>Data cleared</p></div>';
                }
            });

            // Update displays
            this.updateDisplay();
            
            this.showAlert('All data cleared successfully', 'info');
        }
    }

    exportReport() {
        if (!this.currentPatient) {
            this.showAlert('No patient data to export', 'warning');
            return;
        }

        console.log('Exporting report...');
        
        const report = this.generateReport();
        this.downloadReport(report);
        this.showAlert('Report exported successfully', 'success');
    }

    generateReport() {
        const timestamp = new Date().toLocaleString();
        let report = `CLINICAL VENTILATOR DECISION SUPPORT REPORT\nGenerated: ${timestamp}\n\n`;

        // Patient information
        report += `PATIENT INFORMATION:\n`;
        report += `Name/ID: ${this.currentPatient.name}\n`;
        report += `Diagnosis: ${this.currentPatient.diagnosis}\n`;
        report += `Height: ${this.currentPatient.height} cm\n`;
        report += `Sex: ${this.currentPatient.sex}\n`;
        report += `Predicted Body Weight: ${this.currentPatient.pbw.toFixed(1)} kg\n\n`;

        // Current parameters
        report += `CURRENT PARAMETERS:\n`;
        Object.keys(this.currentParameters).forEach(key => {
            if (this.currentParameters[key] !== null) {
                report += `${key}: ${this.currentParameters[key]}\n`;
            }
        });
        report += '\n';

        // Safety alerts
        report += `SAFETY ALERTS:\n`;
        this.activeAlerts.forEach(alert => {
            report += `${alert.type.toUpperCase()}: ${alert.title}\n`;
            report += `${alert.message}\n`;
            if (alert.action) report += `Action: ${alert.action}\n`;
            report += '\n';
        });

        // Recommendations
        if (this.recommendations.length > 0) {
            report += `RECOMMENDATIONS:\n`;
            this.recommendations.forEach(rec => {
                report += `${rec.priority} PRIORITY: ${rec.title}\n`;
                report += `${rec.description}\n`;
                rec.actions.forEach(action => report += `- ${action}\n`);
                report += `Monitoring: ${rec.monitoring}\n\n`;
            });
        }

        // ABG data if available
        if (this.latestAbg) {
            report += `LATEST ABG DATA:\n`;
            report += `pH: ${this.latestAbg.pH}\n`;
            report += `PaCO2: ${this.latestAbg.PaCO2} mmHg\n`;
            report += `PaO2: ${this.latestAbg.PaO2} mmHg\n`;
            report += `HCO3: ${this.latestAbg.HCO3} mEq/L\n`;
            if (this.latestAbg.BE) report += `Base Excess: ${this.latestAbg.BE} mEq/L\n`;
            report += '\n';
        }

        report += `\nThis report was generated by Clinical Ventilator Decision Support System\nFor clinical decision support purposes only. Always use clinical judgment.`;

        return report;
    }

    downloadReport(content) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ventilator_report_${this.currentPatient.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    showAlert(message, type = 'info') {
        console.log('Alert:', type, message);
        
        const alertDiv = document.createElement('div');
        alertDiv.className = 'temp-alert';
        alertDiv.innerHTML = `<span class="status status--${type}">${message}</span>`;
        
        alertDiv.style.cssText = `
            position: fixed;
            top: 90px;
            right: 20px;
            z-index: 1001;
            max-width: 400px;
            padding: 12px;
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-base);
            box-shadow: var(--shadow-lg);
        `;
        
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 4000);
    }

    updateDisplay() {
        this.updatePatientDisplay();
        if (this.currentParameters && Object.keys(this.currentParameters).length > 0) {
            this.updateCalculatedParametersDisplay();
            this.updateSafetyAlertsDisplay();
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing Clinical Ventilator Decision Support Application...');
    const app = new ClinicalVentilatorApp();
    app.init();
    
    // Make available globally for debugging
    window.ventilatorApp = app;
    
    console.log('Clinical Ventilator Decision Support ready for use');
});