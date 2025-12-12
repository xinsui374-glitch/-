import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import * as Tone from 'tone';
import { ZONES, AUDIO_CONSTANTS, PAINTING_URL } from '../constants';
import { InstrumentZone } from '../types';

interface SceneControllerProps {
  onActiveInstrumentsChange: (instruments: InstrumentZone[]) => void;
}

const SceneController: React.FC<SceneControllerProps> = ({ onActiveInstrumentsChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  // Refs for PiP
  const videoRef = useRef<HTMLVideoElement>(document.createElement('video'));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Refs for mutable state (animation loop)
  const sceneState = useRef({
    leftHand: { x: 0, y: 0, z: 0 },
    rightHand: { x: 0, y: 0, z: 0 },
    prevLeftHand: { x: 0, y: 0, z: 0 },
    prevRightHand: { x: 0, y: 0, z: 0 },
    pipaActive: 0,
    fluteActive: 0,
    drumActive: 0,
    isClapping: false,
    activeZones: [] as InstrumentZone[],
  });

  // Three.js Refs
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Tone.js Refs
  const synthRef = useRef<any>({});

  useEffect(() => {
    // 1. Initialize Tone.js
    const initAudio = async () => {
      await Tone.start();
      console.log('Audio started');

      const pipa = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.005, decay: 0.3, sustain: 0.0, release: 0.8 }
      }).toDestination();
      pipa.volume.value = -5;

      const flute = new Tone.MonoSynth({
        oscillator: { type: "sine" },
        envelope: { attack: 0.1, decay: 0.1, sustain: 1, release: 0.8 },
        filterEnvelope: { attack: 0.1, decay: 0.1, sustain: 1, baseFrequency: 300, octaves: 4 }
      }).toDestination();
      flute.volume.value = -8;

      const drum = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 4,
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4 }
      }).toDestination();
      drum.volume.value = 0;

      // Bell sound for Clap
      const bell = new Tone.MetalSynth({
        harmonicity: 3.0,
        modulationIndex: 10,
        resonance: 400,
        octaves: 1.5,
        envelope: { attack: 0.001, decay: 0.5, release: 0.1 },
      }).toDestination();
      bell.volume.value = -5;

      synthRef.current = { pipa, flute, drum, bell };
    };
    initAudio();

    // 2. Initialize Three.js
    if (!containerRef.current) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.z = 1.0; 

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // --- PARTICLE SYSTEM UPGRADE ---
    // Increased density to 320x180 (approx 57k particles) for better resolution of the painting
    const geometry = new THREE.PlaneGeometry(16/9 * 1.2, 1 * 1.2, 320, 180);

    const loader = new THREE.TextureLoader();
    // Load the Han Xizai image
    const texture = loader.load(PAINTING_URL);
    texture.minFilter = THREE.LinearFilter;
    
    const uniforms = {
      uTime: { value: 0 },
      uTexture: { value: texture },
      // Hand points in UV space (0-1) for easier shader distance calc
      uHandPoints: { value: [new THREE.Vector2(-1, -1), new THREE.Vector2(-1, -1)] },
      uActiveZones: { value: new THREE.Vector3(0, 0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) }
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform sampler2D uTexture;
        uniform vec2 uHandPoints[2];
        uniform float uTime;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 vUv = uv;
          
          // Read texture for color
          vec4 texColor = texture2D(uTexture, vUv);
          vColor = texColor.rgb;
          
          // Calculate brightness for base particle size
          float brightness = dot(vColor, vec3(0.299, 0.587, 0.114));
          
          // Interaction Logic
          float dist = 100.0;
          float interactionStrength = 0.0;

          // Check distance to both hands (hands are passed as UV coords)
          for(int i = 0; i < 2; i++) {
             float d = distance(vUv, uHandPoints[i]);
             // If hand is close (radius 0.15), displace
             float influence = smoothstep(0.15, 0.0, d);
             interactionStrength += influence;
          }
          
          vec3 pos = position;
          
          // Displace: Push Z back (away from camera) when touched to create "indent"
          // Add some Sine wave ripple based on time for "breathing" painting
          pos.z += sin(uTime * 2.0 + position.x * 5.0) * 0.02; 
          pos.z -= interactionStrength * 0.15; // Push effect

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          
          // Point Size
          // Slightly reduced base multiplier because we have higher density now
          float size = (2.5 * brightness + 1.2) * (1.0 + interactionStrength * 2.0);
          gl_PointSize = size * (2.0 - pos.z); // Perspective scale hack
          
          vAlpha = texColor.a;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          // Circular particles
          vec2 cxy = 2.0 * gl_PointCoord - 1.0;
          if (dot(cxy, cxy) > 1.0) discard;

          // Slightly transparent output for ghostly effect
          gl_FragColor = vec4(vColor, 0.9);
        }
      `,
      transparent: true,
      depthWrite: false, // Better for dense particle systems overlapping
      blending: THREE.AdditiveBlending
    });
    materialRef.current = material;

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Animation Loop
    const animate = () => {
      requestAnimationFrame(animate);
      
      const st = sceneState.current;
      material.uniforms.uTime.value += 0.01;
      
      // Update Uniforms from State
      // We map hand positions (0-1) directly to shader
      material.uniforms.uHandPoints.value[0].set(st.leftHand.x, st.leftHand.y);
      material.uniforms.uHandPoints.value[1].set(st.rightHand.x, st.rightHand.y);

      // Decay visual effects logic (still used for sound dampening even if shader logic changed)
      st.pipaActive = THREE.MathUtils.lerp(st.pipaActive, 0, 0.1);
      st.drumActive = THREE.MathUtils.lerp(st.drumActive, 0, 0.1);
      
      material.uniforms.uActiveZones.value.set(
        st.pipaActive,
        st.fluteActive,
        st.drumActive
      );

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    // 3. Initialize MediaPipe
    const initMediaPipe = async () => {
      if (!window.Hands) {
        return;
      }

      const hands = new window.Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
      });

      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      hands.onResults((results: any) => {
        // Draw debug skeleton on the PiP canvas
        drawDebugSkeleton(results);
        // Process logic
        processHandResults(results);
      });

      if (videoRef.current) {
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            await hands.send({ image: videoRef.current });
          },
          width: 640, // Lower res for PiP is fine and faster
          height: 360
        });
        camera.start();
      }
    };

    const checkScripts = setInterval(() => {
        if (window.Hands && window.Camera) {
            clearInterval(checkScripts);
            initMediaPipe();
        }
    }, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
      }
      clearInterval(checkScripts);
    };
  }, []);

  // --- PiP Debug Drawing ---
  const drawDebugSkeleton = (results: any) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Match canvas size to video size
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 320;
          canvas.height = video.videoHeight || 180;
      }

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // The video is mirrored via CSS, so the canvas drawing needs to match that visual
      // However, MediaPipe returns normalized coordinates.
      // We can just draw normally and let CSS mirror the canvas too.
      
      if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
          if (window.drawConnectors && window.drawLandmarks) {
              window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {color: '#00FF00', lineWidth: 2});
              window.drawLandmarks(ctx, landmarks, {color: '#FF0000', lineWidth: 1, radius: 2});
          }
        }
      }
      ctx.restore();
  };

  // --- Core Game Logic ---
  const processHandResults = (results: any) => {
    const st = sceneState.current;
    const { pipa, flute, drum, bell } = synthRef.current;
    
    let currentLeft = null;
    let currentRight = null;

    if (results.multiHandLandmarks && results.multiHandedness) {
      for (let i = 0; i < results.multiHandLandmarks.length; i++) {
        const landmarks = results.multiHandLandmarks[i];
        const classification = results.multiHandedness[i];
        const isRight = classification.label === 'Right'; 
        
        const indexTip = landmarks[8];
        
        // Map MediaPipe (0 top-left -> 1 bottom-right) to Shader UV (0 bottom-left -> 1 top-right)
        // AND handle mirroring.
        // User sees mirrored video. If they move hand right physically, video shows it on right.
        // MP returns x:0(left) -> x:1(right).
        // Since we mirrored video with CSS, we should process X as (1-x) to match standard screen coords if we want "mirror" logic.
        
        const point = {
          x: 1.0 - indexTip.x, // Mirror X for interaction
          y: 1.0 - indexTip.y, // Invert Y for UV space (0 is bottom)
        };
        
        const correctedPoint = { x: point.x, y: point.y, z: indexTip.z };

        if (isRight) {
          currentRight = correctedPoint;
        } else {
          currentLeft = correctedPoint;
        }
      }
    }

    // Move hands off-screen if lost tracking
    if (!currentRight) st.rightHand = { x: -1, y: -1, z: 0 };
    if (!currentLeft) st.leftHand = { x: -1, y: -1, z: 0 };

    const activeZones: InstrumentZone[] = [];

    // 1. PIPA (Zone A: 0.1 - 0.3) - Right Hand Index
    if (currentRight) {
        st.prevRightHand = st.rightHand;
        st.rightHand = currentRight;

        const velX = st.rightHand.x - st.prevRightHand.x;
        const velY = st.rightHand.y - st.prevRightHand.y;
        const velocity = Math.sqrt(velX * velX + velY * velY);

        if (st.rightHand.x > ZONES.A.min && st.rightHand.x < ZONES.A.max) {
             if (velocity > AUDIO_CONSTANTS.PIPA_VELOCITY_THRESHOLD) {
                 if (pipa && st.pipaActive < 0.1) { 
                     const notes = ["C4", "D4", "E4", "G4", "A4"];
                     const note = notes[Math.floor(Math.random() * notes.length)];
                     pipa.triggerAttackRelease(note, "8n");
                     st.pipaActive = 1.0; 
                 }
             }
             activeZones.push(InstrumentZone.PIPA);
        }
    }

    // 2. FLUTE (Zone B: 0.4 - 0.6) - Left Hand Index
    let isFluteZone = false;
    if (currentLeft) {
        st.prevLeftHand = st.leftHand;
        st.leftHand = currentLeft;

        if (st.leftHand.x > ZONES.B.min && st.leftHand.x < ZONES.B.max) {
            isFluteZone = true;
            activeZones.push(InstrumentZone.FLUTE);
            
            // Map Y (0-1) to Pitch. 
            const pitch = 200 + (st.leftHand.y * 600); 
            
            if (flute) {
                flute.frequency.rampTo(pitch, 0.1);
                if (st.fluteActive === 0) {
                     flute.triggerAttack(pitch);
                }
            }
            st.fluteActive = 1.0;
        }
    }
    
    if (!isFluteZone && st.fluteActive > 0) {
        if (flute) flute.triggerRelease();
        st.fluteActive = 0;
    }

    // 3. DRUM (Right Side or Specific Gesture)
    const checkDrum = (curr: any, prev: any) => {
        if (!curr) return false;
        if (curr.x > ZONES.C.min && curr.x < ZONES.C.max) {
             // In UV space, Y=0 is bottom, Y=1 is top.
             // Downward motion means Y decreases (becomes smaller).
             // So (curr - prev) should be negative.
             const velY = curr.y - prev.y; 
            if (velY < -AUDIO_CONSTANTS.DRUM_VELOCITY_THRESHOLD) {
                 return true;
            }
        }
        return false;
    };

    if (checkDrum(st.rightHand, st.prevRightHand) || checkDrum(st.leftHand, st.prevLeftHand)) {
        if (drum && st.drumActive < 0.2) { 
             drum.triggerAttackRelease("C1", "8n");
             st.drumActive = 1.0;
        }
        activeZones.push(InstrumentZone.DRUM);
    } else if ((st.rightHand.x > ZONES.C.min) || (st.leftHand && st.leftHand.x > ZONES.C.min)) {
        activeZones.push(InstrumentZone.DRUM);
    }

    // 4. CLAP (Bell Sound) - When both hands are close
    if (currentLeft && currentRight) {
        const dx = currentLeft.x - currentRight.x;
        const dy = currentLeft.y - currentRight.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Threshold check for clap
        if (dist < AUDIO_CONSTANTS.CLAP_DISTANCE_THRESHOLD) {
            if (!st.isClapping) {
                if (bell) {
                    // Trigger a high bell sound
                    bell.triggerAttackRelease("C7", "8n");
                }
                st.isClapping = true;
            }
        } else if (dist > AUDIO_CONSTANTS.CLAP_RESET_THRESHOLD) {
            // Hysteresis reset
            st.isClapping = false;
        }
    } else {
        st.isClapping = false;
    }

    const prevZones = st.activeZones;
    const diff = activeZones.length !== prevZones.length || !activeZones.every(z => prevZones.includes(z));
    
    if (diff) {
        st.activeZones = activeZones;
        onActiveInstrumentsChange([...activeZones]);
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-black">
        <div ref={containerRef} className="w-full h-full" />

        {/* PiP Camera View - Bottom Right */}
        <div className="absolute bottom-5 right-5 w-64 h-36 rounded-lg border border-stone-700/50 bg-black/80 overflow-hidden shadow-2xl z-50">
             {/* Raw Video */}
             <video 
                ref={videoRef} 
                className="absolute top-0 left-0 w-full h-full object-cover -scale-x-100 opacity-60" 
                playsInline 
                muted 
            />
            {/* Skeleton Canvas Overlay */}
            <canvas 
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full object-cover -scale-x-100"
            />
            <div className="absolute bottom-1 left-2 text-[10px] text-stone-500 font-mono">
                VISION DEBUG
            </div>
        </div>
    </div>
  );
};

export default SceneController;