/* ==========================================================================
   TypeBloom Studio — Offline MP4 (WebCodecs H.264 + Pure-JS ISO BMFF Muxer),
   Transparent WebM (VP9 Alpha), PNG & SVG Exporter
   ========================================================================== */

(function (global) {
  'use strict';

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 2500);
  }

  /* ------------------------------------------------------------------------
     Lightweight Pure-JS ISO BMFF / MP4 Muxer for WebCodecs H.264 AVC Frames
     Produces standard playable .mp4 files 100% offline with zero dependencies.
     ------------------------------------------------------------------------ */
  function u32(val) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, val >>> 0, false);
    return b;
  }

  function u16(val) {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setUint16(0, val & 0xffff, false);
    return b;
  }

  function ascii(str) {
    const b = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i);
    return b;
  }

  function concatBytes(arrays) {
    let total = 0;
    for (let i = 0; i < arrays.length; i++) total += arrays[i].length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < arrays.length; i++) {
      out.set(arrays[i], offset);
      offset += arrays[i].length;
    }
    return out;
  }

  function box(type, ...parts) {
    const payload = concatBytes(parts);
    return concatBytes([u32(payload.length + 8), ascii(type), payload]);
  }

  function fullBox(type, version, flags, ...parts) {
    const vf = new Uint8Array([version, (flags >> 16) & 0xff, (flags >> 8) & 0xff, flags & 0xff]);
    return box(type, vf, ...parts);
  }

  function muxH264ToMP4(chunks, avcC, width, height, fps) {
    const timescale = fps * 1000;
    const frameDur = 1000;
    const totalDur = chunks.length * frameDur;

    const ftyp = box('ftyp', ascii('isom'), u32(0x200), ascii('isomiso2avc1mp41'));

    const mvhd = fullBox('mvhd', 0, 0,
      u32(0), u32(0), u32(timescale), u32(totalDur),
      u32(0x00010000), u16(0x0100), new Uint8Array(10),
      u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000),
      new Uint8Array(24), u32(2)
    );

    const tkhd = fullBox('tkhd', 0, 3,
      u32(0), u32(0), u32(1), u32(0), u32(totalDur),
      new Uint8Array(8), u16(0), u16(0), u16(0), u16(0),
      u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000),
      u32(width << 16), u32(height << 16)
    );

    const mdhd = fullBox('mdhd', 0, 0, u32(0), u32(0), u32(timescale), u32(totalDur), u16(0x55c4), u16(0));
    const hdlr = fullBox('hdlr', 0, 0, u32(0), ascii('vide'), new Uint8Array(12), ascii('VideoHandler\0'));
    const vmhd = fullBox('vmhd', 0, 1, new Uint8Array(8));
    const dref = fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1));
    const dinf = box('dinf', dref);

    const avcCBox = box('avcC', avcC);
    const avc1 = box('avc1',
      new Uint8Array(6), u16(1), new Uint8Array(16),
      u16(width), u16(height),
      u32(0x00480000), u32(0x00480000), u32(0), u16(1),
      new Uint8Array(32), u16(0x0018), u16(0xffff),
      avcCBox
    );
    const stsd = fullBox('stsd', 0, 0, u32(1), avc1);
    const stts = fullBox('stts', 0, 0, u32(1), u32(chunks.length), u32(frameDur));

    const keyIndices = [];
    for (let i = 0; i < chunks.length; i++) {
      if (chunks[i].isKey) keyIndices.push(u32(i + 1));
    }
    const stss = fullBox('stss', 0, 0, u32(keyIndices.length), ...keyIndices);
    const stsc = fullBox('stsc', 0, 0, u32(1), u32(1), u32(chunks.length), u32(1));
    const stsz = fullBox('stsz', 0, 0, u32(0), u32(chunks.length), ...chunks.map((c) => u32(c.data.length)));

    // Calculate mdat data offset = ftyp + moov + 8 bytes mdat header
    const placeholderStco = fullBox('stco', 0, 0, u32(1), u32(0));
    const buildMoov = (stcoBox) => {
      const stbl = box('stbl', stsd, stts, stss, stsc, stsz, stcoBox);
      const minf = box('minf', vmhd, dinf, stbl);
      const mdia = box('mdia', mdhd, hdlr, minf);
      const trak = box('trak', tkhd, mdia);
      return box('moov', mvhd, trak);
    };

    const tempMoov = buildMoov(placeholderStco);
    const mdatOffset = ftyp.length + tempMoov.length + 8;
    const realMoov = buildMoov(fullBox('stco', 0, 0, u32(1), u32(mdatOffset)));
    const mdat = box('mdat', ...chunks.map((c) => c.data));

    return new Blob([ftyp, realMoov, mdat], { type: 'video/mp4' });
  }

  /* ------------------------------------------------------------------------
     Export using WebCodecs VideoEncoder (Frame-Exact Offline MP4)
     ------------------------------------------------------------------------ */
  async function exportMP4WebCodecs(opts, onProgress) {
    const { width, height, duration, fps, text, state } = opts;
    // H.264 requires even dimensions
    const w = width % 2 === 0 ? width : width - 1;
    const h = height % 2 === 0 ? height : height - 1;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const totalFrames = Math.max(1, Math.round(duration * fps));
    const encodedChunks = [];
    let avcC = null;

    const encoder = new VideoEncoder({
      output: (chunk, metadata) => {
        if (metadata && metadata.decoderConfig && metadata.decoderConfig.description && !avcC) {
          avcC = new Uint8Array(metadata.decoderConfig.description);
        }
        const buf = new Uint8Array(chunk.byteLength);
        chunk.copyTo(buf);
        encodedChunks.push({ data: buf, isKey: chunk.type === 'key' });
      },
      error: (err) => {
        throw err;
      }
    });

    const codecCandidates = ['avc1.640028', 'avc1.4d002a', 'avc1.42001f'];
    let chosenCodec = null;
    for (const c of codecCandidates) {
      const support = await VideoEncoder.isConfigSupported({
        codec: c,
        width: w,
        height: h,
        bitrate: w >= 1280 ? 6_000_000 : 3_500_000,
        framerate: fps
      });
      if (support.supported) {
        chosenCodec = c;
        break;
      }
    }
    if (!chosenCodec) throw new Error('No supported H.264 WebCodecs profile');

    encoder.configure({
      codec: chosenCodec,
      width: w,
      height: h,
      bitrate: w >= 1280 ? 6_000_000 : 3_500_000,
      framerate: fps,
      avc: { format: 'avc' }
    });

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      global.TypeBloomEngines.renderFrame(ctx, w, h, text, state, t);

      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((f * 1_000_000) / fps),
        duration: Math.round(1_000_000 / fps)
      });
      encoder.encode(frame, { keyFrame: f % fps === 0 });
      frame.close();

      if (onProgress && f % 3 === 0) {
        onProgress((f + 1) / totalFrames, `Encoding MP4 frame ${f + 1} / ${totalFrames}...`);
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    await encoder.flush();
    encoder.close();

    if (!avcC || encodedChunks.length === 0) {
      throw new Error('H.264 decoderConfig description unavailable');
    }

    if (onProgress) onProgress(0.98, 'Muxing MP4 container...');
    return muxH264ToMP4(encodedChunks, avcC, w, h, fps);
  }

  /* ------------------------------------------------------------------------
     Export using MediaRecorder (Transparent WebM VP9 Alpha OR MP4 Fallback)
     ------------------------------------------------------------------------ */
  async function exportMediaRecorder(opts, mimeList, onProgress) {
    const { width, height, duration, fps, text, state } = opts;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    let mimeType = '';
    for (const m of mimeList) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) {
        mimeType = m;
        break;
      }
    }

    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 6_500_000 } : undefined);
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    });

    recorder.start(250);
    const totalFrames = Math.round(duration * fps);
    const frameMs = 1000 / fps;
    const startTime = performance.now();

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      global.TypeBloomEngines.renderFrame(ctx, width, height, text, state, t);
      if (onProgress && f % 3 === 0) {
        onProgress((f + 1) / totalFrames, `Recording frame ${f + 1} / ${totalFrames}...`);
      }
      const target = startTime + (f + 1) * frameMs;
      const wait = Math.max(0, target - performance.now());
      await new Promise((r) => setTimeout(r, wait));
    }

    recorder.stop();
    return done;
  }

  async function exportAnimation(opts, onProgress) {
    const safeName = (opts.presetName || 'TypeBloom').replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');

    if (opts.format === 'png') {
      const canvas = document.createElement('canvas');
      canvas.width = opts.width;
      canvas.height = opts.height;
      const ctx = canvas.getContext('2d');
      global.TypeBloomEngines.renderFrame(ctx, opts.width, opts.height, opts.text, opts.state, opts.previewTime || 2.0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      triggerDownload(blob, `${safeName}.png`);
      return;
    }

    if (opts.format === 'webm-alpha') {
      const blob = await exportMediaRecorder(
        opts,
        ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'],
        onProgress
      );
      triggerDownload(blob, `${safeName}_transparent.webm`);
      return;
    }

    // MP4 export (Standard, Green Screen, or Pure Black)
    let blob = null;
    if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
      try {
        blob = await exportMP4WebCodecs(opts, onProgress);
      } catch (err) {
        console.warn('WebCodecs MP4 fallback to MediaRecorder:', err);
      }
    }

    if (!blob) {
      blob = await exportMediaRecorder(
        opts,
        ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'],
        onProgress
      );
    }

    const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    const suffix = opts.state.bgMode === 'greenscreen' ? '_greenscreen' : opts.state.bgMode === 'black' ? '_black' : '';
    triggerDownload(blob, `${safeName}${suffix}.${ext}`);
  }

  function exportSVG(canvas, text, state, presetName) {
    const palette = global.TypeBloomCatalog.PALETTE_MAP[state.paletteId] || global.TypeBloomCatalog.PALETTES[0];
    const dataUrl = canvas.toDataURL('image/png');
    const bgRect = state.bgMode === 'transparent'
      ? ''
      : `<rect width="100%" height="100%" fill="${state.bgMode === 'greenscreen' ? '#00ff00' : state.bgMode === 'black' ? '#000000' : palette.bg}"/>`;

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvas.width} ${canvas.height}" width="${canvas.width}" height="${canvas.height}">
  <title>${presetName} — ${text.replace(/[<>&]/g, '')}</title>
  ${bgRect}
  <image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}" />
</svg>`;
    const safeName = (presetName || 'TypeBloom').replace(/[^a-z0-9]+/gi, '_');
    triggerDownload(new Blob([svg], { type: 'image/svg+xml' }), `${safeName}.svg`);
  }

  global.TypeBloomExporter = {
    exportAnimation,
    exportSVG,
    muxH264ToMP4
  };
})(typeof window !== 'undefined' ? window : globalThis);
