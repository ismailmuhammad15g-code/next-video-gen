// Root.tsx - Single Complete File
import React, { useEffect, useRef } from 'react';
import { Composition, AbsoluteFill, useVideoConfig } from 'remotion';
import * as THREE from 'three';

// ============================================
// EARTH 3D COMPONENT
// ============================================
interface Earth3DProps {
  width: number;
  height: number;
  rotationSpeed?: number;
}

const Earth3D: React.FC<Earth3DProps> = ({ 
  width, 
  height, 
  rotationSpeed = 0.001 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const earthRef = useRef<THREE.Mesh | null>(null);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera Setup
    const camera = new THREE.PerspectiveCamera(
      75,
      width / height,
      0.1,
      10000
    );
    camera.position.z = 2.5;

    // Renderer Setup
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      precision: 'highp'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowShadowMap;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // ============================================
    // CREATE REALISTIC EARTH TEXTURE
    // ============================================
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Ocean base color
      ctx.fillStyle = '#1a3a52';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Add ocean gradient
      const oceanGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      oceanGradient.addColorStop(0, '#0d1f2d');
      oceanGradient.addColorStop(0.5, '#1a4d7a');
      oceanGradient.addColorStop(1, '#0d1f2d');
      ctx.fillStyle = oceanGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Land color palette
      const landColor1 = '#2d5016';
      const landColor2 = '#3d6b1f';
      const landColor3 = '#1a3d0a';

      // North America
      ctx.fillStyle = landColor1;
      ctx.beginPath();
      ctx.ellipse(250, 400, 200, 180, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // South America
      ctx.fillStyle = landColor2;
      ctx.beginPath();
      ctx.ellipse(380, 700, 100, 150, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Europe
      ctx.fillStyle = landColor1;
      ctx.beginPath();
      ctx.ellipse(1100, 350, 120, 90, 0, 0, Math.PI * 2);
      ctx.fill();

      // Africa
      ctx.fillStyle = landColor3;
      ctx.beginPath();
      ctx.ellipse(1250, 650, 180, 220, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Middle East
      ctx.fillStyle = landColor2;
      ctx.beginPath();
      ctx.ellipse(1350, 500, 100, 80, 0, 0, Math.PI * 2);
      ctx.fill();

      // Asia
      ctx.fillStyle = landColor1;
      ctx.beginPath();
      ctx.ellipse(1800, 450, 350, 280, 0, 0, Math.PI * 2);
      ctx.fill();

      // Australia
      ctx.fillStyle = landColor2;
      ctx.beginPath();
      ctx.ellipse(2100, 850, 100, 90, 0, 0, Math.PI * 2);
      ctx.fill();

      // Greenland
      ctx.fillStyle = landColor1;
      ctx.beginPath();
      ctx.ellipse(800, 200, 80, 120, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Antarctica (bottom)
      ctx.fillStyle = landColor3;
      ctx.fillRect(0, 1800, canvas.width, 248);

      // Add realistic clouds with noise
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 120; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 80 + 40;
        const opacity = Math.random() * 0.6 + 0.2;
        
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
        
        // Cloud wisps
        ctx.fillStyle = `rgba(200, 220, 255, ${opacity * 0.5})`;
        ctx.beginPath();
        ctx.arc(x + size * 0.3, y - size * 0.2, size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Add some noise for texture detail
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 20;
        data[i] += noise;
        data[i + 1] += noise;
        data[i + 2] += noise;
      }
      ctx.putImageData(imageData, 0, 0);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;

    // ============================================
    // CREATE EARTH GEOMETRY & MATERIAL
    // ============================================
    const geometry = new THREE.IcosahedronGeometry(1, 128);

    const material = new THREE.MeshPhongMaterial({
      map: texture,
      shininess: 15,
      emissive: 0x1a2a3a,
      emissiveIntensity: 0.15,
      side: THREE.FrontSide,
      wireframe: false,
    });

    const earth = new THREE.Mesh(geometry, material);
    earth.castShadow = true;
    earth.receiveShadow = true;
    scene.add(earth);
    earthRef.current = earth;

    // ============================================
    // ADD ATMOSPHERE GLOW
    // ============================================
    const atmosphereGeometry = new THREE.IcosahedronGeometry(1.03, 128);
    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x87ceeb,
      transparent: true,
      opacity: 0.2,
      side: THREE.BackSide,
    });
    const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphere);

    // Add second atmosphere layer for more glow
    const atmosphereGeometry2 = new THREE.IcosahedronGeometry(1.05, 64);
    const atmosphereMaterial2 = new THREE.MeshBasicMaterial({
      color: 0x4da6ff,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide,
    });
    const atmosphere2 = new THREE.Mesh(atmosphereGeometry2, atmosphereMaterial2);
    scene.add(atmosphere2);

    // ============================================
    // LIGHTING SETUP
    // ============================================
    // Main sun light
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.8);
    sunLight.position.set(5, 3, 5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 4096;
    sunLight.shadow.mapSize.height = 4096;
    sunLight.shadow.camera.far = 10;
    scene.add(sunLight);

    // Ambient light for overall illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // Rim light for edge glow
    const rimLight = new THREE.DirectionalLight(0x87ceeb, 0.5);
    rimLight.position.set(-5, -2, -5);
    scene.add(rimLight);

    // ============================================
    // CREATE STARFIELD BACKGROUND
    // ============================================
    const starsGeometry = new THREE.BufferGeometry();
    const starsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.025,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
    });

    const starsVertices = [];
    for (let i = 0; i < 15000; i++) {
      const x = (Math.random() - 0.5) * 300;
      const y = (Math.random() - 0.5) * 300;
      const z = (Math.random() - 0.5) * 300;
      starsVertices.push(x, y, z);
    }

    starsGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(starsVertices), 3)
    );

    const stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);

    // ============================================
    // ANIMATION LOOP
    // ============================================
    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);

      if (earthRef.current) {
        earthRef.current.rotation.y += rotationSpeed;
        earthRef.current.rotation.x += rotationSpeed * 0.15;
      }

      // Subtle camera movement
      camera.position.x = Math.sin(Date.now() * 0.0001) * 0.3;
      camera.position.y = Math.cos(Date.now() * 0.00008) * 0.2;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    // ============================================
    // HANDLE RESIZE
    // ============================================
    const handleResize = () => {
      if (containerRef.current) {
        const newWidth = containerRef.current.clientWidth;
        const newHeight = containerRef.current.clientHeight;
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      }
    };

    window.addEventListener('resize', handleResize);

    // ============================================
    // CLEANUP
    // ============================================
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      if (containerRef.current && renderer.domElement.parentNode === containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      atmosphereGeometry.dispose();
      atmosphereMaterial.dispose();
      atmosphereGeometry2.dispose();
      atmosphereMaterial2.dispose();
      starsGeometry.dispose();
      starsMaterial.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, [width, height, rotationSpeed]);

  return (
    <div
      ref={containerRef}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        overflow: 'hidden',
        background: 'radial-gradient(ellipse at bottom, #0a1428 0%, #000000 100%)',
      }}
    />
  );
};

// ============================================
// EARTH SCENE COMPONENT (FOR REMOTION)
// ============================================
const EarthScene: React.FC = () => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: '#000000' }}>
      <Earth3D 
        width={width} 
        height={height} 
        rotationSpeed={0.0015}
      />
    </AbsoluteFill>
  );
};

// ============================================
// REMOTION ROOT COMPOSITION
// ============================================
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Earth3D-Animation"
      component={EarthScene}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{}}
    />
  );
};

export default RemotionRoot;