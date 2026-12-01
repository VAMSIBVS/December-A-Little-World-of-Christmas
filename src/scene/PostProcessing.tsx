import React from 'react';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { useWorld } from '../store/worldStore';

export const PostProcessing: React.FC<{ runtimeDisableBloom?: boolean }> = ({
  runtimeDisableBloom = false,
}) => {
  const { settings } = useWorld();

  if (!settings.bloomEnabled || settings.quality === 'LOW' || runtimeDisableBloom) {
    return null;
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        luminanceThreshold={1.12}
        mipmapBlur
        levels={4}
        resolutionScale={0.5}
        intensity={0.42}
        radius={0.5}
      />
    </EffectComposer>
  );
};
