/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import * as THREE from 'three';

export const LAYER_SEAM = 0.001;

export function layerZ(layers, gap) {
  const g = Math.max(0, Number(gap) || 0);
  const wd = layers.whiteDepth;
  const bd = layers.blackDepth;
  const rd = layers.resultDepth;
  return {
    white: 0,
    black: wd / 2 + LAYER_SEAM + g + bd / 2,
    result: wd / 2 + LAYER_SEAM + g + bd + LAYER_SEAM + g + rd / 2
  };
}

export function createWBModel(width, height, isStudioMode) {
  const GRID_WIDTH = Math.max(1, Math.floor(Number(width) || 1));
  const GRID_HEIGHT = Math.max(1, Math.floor(Number(height) || 1));
  const studio = Boolean(isStudioMode);

  const group = new THREE.Group();
  const whiteMeshes = [];
  const blackMeshes = [];
  const resultMeshes = [];

  const cell = studio ? 2.6 / Math.max(GRID_WIDTH, GRID_HEIGHT) : 2.2;
  const size = studio ? cell * 0.94 : cell;
  const whiteDepth = studio ? cell * 0.4 : 0.24;
  const blackDepth = studio ? cell * 0.24 : 0.14;
  const resultDepth = studio ? cell * 0.24 : 0.14;
  const resultSize = size * 0.97;

  const whiteGeometry = new THREE.BoxGeometry(size, size, whiteDepth);
  const blackGeometry = new THREE.BoxGeometry(size, size, blackDepth);
  const resultGeometry = new THREE.BoxGeometry(resultSize, resultSize, resultDepth);
  const whiteMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const edgeGeometries = [];
  let edgeMaterial = null;

  if (!studio) {
    edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x8b96ad,
      transparent: true,
      opacity: 0.95
    });
    edgeGeometries.push(
      new THREE.EdgesGeometry(whiteGeometry),
      new THREE.EdgesGeometry(blackGeometry),
      new THREE.EdgesGeometry(resultGeometry)
    );
  }

  const base = layerZ({ whiteDepth, blackDepth, resultDepth }, 0);

  for (let row = 0; row < GRID_HEIGHT; row += 1) {
    for (let col = 0; col < GRID_WIDTH; col += 1) {
      const x = (col - (GRID_WIDTH - 1) / 2) * cell;
      const y = ((GRID_HEIGHT - 1) / 2 - row) * cell;
      const userData = { x, y, whiteDepth, blackDepth, resultDepth };

      const white = new THREE.Mesh(whiteGeometry, whiteMaterial);
      white.position.set(x, y, base.white);
      white.castShadow = true;
      white.matrixAutoUpdate = false;
      white.updateMatrix();
      white.userData = userData;

      const black = new THREE.Mesh(blackGeometry, new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0
      }));
      black.position.set(x, y, base.black);
      black.matrixAutoUpdate = false;
      black.updateMatrix();
      black.userData = userData;

      const result = new THREE.Mesh(resultGeometry, new THREE.MeshBasicMaterial({
        color: 0xffffff
      }));
      result.position.set(x, y, base.result);
      result.matrixAutoUpdate = false;
      result.updateMatrix();
      result.userData = userData;

      if (edgeMaterial) {
        white.add(new THREE.LineSegments(edgeGeometries[0], edgeMaterial));
        black.add(new THREE.LineSegments(edgeGeometries[1], edgeMaterial));
        result.add(new THREE.LineSegments(edgeGeometries[2], edgeMaterial));
      }

      group.add(white, black, result);
      whiteMeshes.push(white);
      blackMeshes.push(black);
      resultMeshes.push(result);
    }
  }

  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    whiteGeometry.dispose();
    blackGeometry.dispose();
    resultGeometry.dispose();
    whiteMaterial.dispose();
    for (let i = 0; i < edgeGeometries.length; i += 1) {
      edgeGeometries[i].dispose();
    }
    if (edgeMaterial) edgeMaterial.dispose();
    for (let i = 0; i < blackMeshes.length; i += 1) {
      blackMeshes[i].material.dispose();
    }
    for (let i = 0; i < resultMeshes.length; i += 1) {
      resultMeshes[i].material.dispose();
    }
  };

  return {
    group,
    whiteMeshes,
    blackMeshes,
    resultMeshes,
    GRID_WIDTH,
    GRID_HEIGHT,
    cell,
    dispose
  };
}