import { useEffect, useRef } from 'react';
import * as BABYLON from 'babylonjs';
import 'babylonjs-loaders';
import { useAnimation } from '../contexts/AnimationContext';

const ThreeDViewer = () => {
  const canvasRef = useRef(null);
  const animationsRef = useRef({
    hi: null,
    idle: null,
    thinking_start: null,
    thinking: null,
    thinking_end: null
  });
  const { currentAnimation } = useAnimation();

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const engine = new BABYLON.Engine(canvas, true);
    const scene = new BABYLON.Scene(engine);

    // Make scene transparent
    scene.clearColor = new BABYLON.Color4(0, 0, 0, 0);

    // Camera
    const camera = new BABYLON.ArcRotateCamera(
      "camera",
      Math.PI * 1.5,
      Math.PI / 2,
      4.5,
      new BABYLON.Vector3(-1, 2, 0),
      scene
    );
    
    camera.inputs.clear();

    // Lights
    const light = new BABYLON.HemisphericLight(
      "light",
      new BABYLON.Vector3(0, 1, 0),
      scene
    );
    light.intensity = 0.7;

    const directionalLight = new BABYLON.DirectionalLight(
      "dirLight",
      new BABYLON.Vector3(-1, -2, -1),
      scene
    );
    directionalLight.intensity = 0.5;

    // Load GLB model
    BABYLON.SceneLoader.Append("/assets/", "merlin.glb", scene, (loadedScene) => {
      console.log("Model loaded successfully");
      camera.setTarget(new BABYLON.Vector3(0, 1.3, 0));

      if (loadedScene.animationGroups && loadedScene.animationGroups.length > 0) {
        console.log('[3dViewer] Available animations:', loadedScene.animationGroups.map(ag => ag.name));

        // Find and store animations by name
        const hiAnimation = loadedScene.animationGroups.find(ag => ag.name === "hi");
        const idleAnimation = loadedScene.animationGroups.find(ag => ag.name === "idle");
        const thinkingStartAnimation = loadedScene.animationGroups.find(ag => ag.name === "thinking_start");
        const thinkingAnimation = loadedScene.animationGroups.find(ag => ag.name === "thinking");
        const thinkingEndAnimation = loadedScene.animationGroups.find(ag => ag.name === "thinking_end");

        // Store references for later use
        animationsRef.current = {
          hi: hiAnimation,
          idle: idleAnimation,
          thinking_start: thinkingStartAnimation,
          thinking: thinkingAnimation,
          thinking_end: thinkingEndAnimation,
        };

        console.log('[3dViewer] Animations found:', {
          hi: !!hiAnimation,
          idle: !!idleAnimation,
          thinking_start: !!thinkingStartAnimation,
          thinking: !!thinkingAnimation,
          thinking_end: !!thinkingEndAnimation,
        });

        if (hiAnimation && idleAnimation) {
          // Play "hi" animation once on startup
          hiAnimation.start(false);

          // When "hi" completes, start looping "idle"
          hiAnimation.onAnimationGroupEndObservable.addOnce(() => {
            idleAnimation.start(true);
          });
        } else if (idleAnimation) {
          // Fallback: just play idle if hi not found
          idleAnimation.start(true);
        } else {
          // Fallback: play first animation if named ones not found
          loadedScene.animationGroups[0].start(true);
        }
      }
    }, null, (scene, message, exception) => {
      console.error("Error loading model:", message, exception);
    });

    // Render loop
    engine.runRenderLoop(() => {
      scene.render();
    });

    // Handle resize
    const handleResize = () => {
      engine.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.dispose();
    };
  }, []);

  // Listen to animation context changes and play appropriate animation
  useEffect(() => {
    console.log('[3dViewer] Animation state changed to:', currentAnimation);
    const animations = animationsRef.current;

    // Check if animations are loaded
    const animsLoaded = Object.values(animations).some(a => a !== null);
    console.log('[3dViewer] Animations loaded:', animsLoaded, animations);

    if (!animsLoaded) {
      console.log('[3dViewer] ⚠️ Animations not loaded yet, skipping');
      return;
    }

    // Stop all animations (but don't reset - let them keep their final pose)
    console.log('[3dViewer] Stopping all animations');
    Object.values(animations).forEach(anim => {
      if (anim) {
        anim.stop();
      }
    });

    // Play the requested animation
    if (currentAnimation === 'thinking') {
      console.log('[3dViewer] ▶️ Playing THINKING sequence');
      // Start thinking sequence: thinking_start -> thinking (loop)
      if (animations.thinking_start && animations.thinking) {
        animations.thinking_start.reset();
        animations.thinking_start.start(false);
        animations.thinking_start.onAnimationGroupEndObservable.addOnce(() => {
          if (animations.thinking) {
            animations.thinking.reset();
            animations.thinking.start(true);
          }
        });
      } else if (animations.thinking) {
        // Fallback if thinking_start doesn't exist
        animations.thinking.reset();
        animations.thinking.start(true);
      }
    } else if (currentAnimation === 'idle') {
      console.log('[3dViewer] ▶️ Playing IDLE sequence');
      // End thinking sequence: thinking_end -> idle (loop)
      if (animations.thinking_end && animations.idle) {
        console.log('[3dViewer] Using thinking_end → idle transition');
        console.log('[3dViewer] thinking_end animation:', animations.thinking_end);
        console.log('[3dViewer] thinking_end isPlaying before reset:', animations.thinking_end.isPlaying);

        animations.thinking_end.reset();
        animations.thinking_end.start(false);

        console.log('[3dViewer] thinking_end started, isPlaying:', animations.thinking_end.isPlaying);
        console.log('[3dViewer] thinking_end frame range:', {
          from: animations.thinking_end.from,
          to: animations.thinking_end.to,
        });

        animations.thinking_end.onAnimationGroupEndObservable.addOnce(() => {
          console.log('[3dViewer] ✅ thinking_end COMPLETED, starting idle loop');
          if (animations.idle) {
            animations.idle.reset();
            animations.idle.start(true);
            console.log('[3dViewer] ✅ idle loop started, isPlaying:', animations.idle.isPlaying);
          }
        });

        // Add timeout to detect if thinking_end doesn't complete
        setTimeout(() => {
          if (animations.thinking_end.isPlaying) {
            console.warn('[3dViewer] ⚠️ WARNING: thinking_end still playing after 5 seconds!');
          }
        }, 5000);
      } else if (animations.idle) {
        console.log('[3dViewer] Direct idle loop (no thinking_end)');
        // Fallback if thinking_end doesn't exist
        animations.idle.reset();
        animations.idle.start(true);
      } else {
        console.warn('[3dViewer] ⚠️ WARNING: No idle or thinking_end animation available!');
      }
    } else if (currentAnimation === 'hi' && animations.hi) {
      console.log('[3dViewer] ▶️ Playing HI animation');
      console.log('[3dViewer] Hi animation object:', animations.hi);
      animations.hi.reset();
      animations.hi.start(false);
      console.log('[3dViewer] Hi animation started, waiting for completion...');
      // Return to idle after hi completes
      animations.hi.onAnimationGroupEndObservable.addOnce(() => {
        console.log('[3dViewer] Hi animation complete, starting idle loop');
        if (animations.idle) {
          animations.idle.reset();
          animations.idle.start(true);
        }
      });
    } else {
      console.log('[3dViewer] ⚠️ Unknown animation state or animation not available:', currentAnimation);
    }
  }, [currentAnimation]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
    />
  );
};

export default ThreeDViewer;