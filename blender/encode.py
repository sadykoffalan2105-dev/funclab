"""Joins the rendered frames into an mp4. usage: blender -b --factory-startup --python encode.py -- FRAMES_DIR OUT.mp4 LAST_FRAME [CRF] [FPS]"""
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]; src, out, n = a[0], a[1], int(a[2]); crf = a[3] if len(a) > 3 else 'MEDIUM'
sc = bpy.context.scene; se = sc.sequence_editor_create(); strips = se.strips
s = strips.new_image('film', os.path.join(src, 'f0001.jpg'), 1, 1)
for i in range(2, n + 1): s.elements.append(f'f{i:04d}.jpg')
s.frame_final_duration = n
sc.frame_start, sc.frame_end = 1, n; r = sc.render; r.resolution_x, r.resolution_y = bpy.data.images.load(os.path.join(src, 'f0001.jpg')).size; r.resolution_percentage, r.fps = 100, int(a[4]) if len(a) > 4 else 24
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
if hasattr(r.image_settings, 'media_type'): r.image_settings.media_type = 'VIDEO'
r.image_settings.file_format = 'FFMPEG'; f = r.ffmpeg; f.format = 'MPEG4'; f.codec = 'H264'; f.constant_rate_factor = crf; f.ffmpeg_preset = 'BEST'; f.gopsize = r.fps; f.audio_codec = 'NONE'
r.use_file_extension = False; r.filepath = out; r.use_sequencer = True
bpy.ops.render.render(animation=True); print('DONE', os.path.getsize(out))
