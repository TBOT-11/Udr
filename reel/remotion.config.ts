import {Config} from '@remotion/cli/config';
Config.setBrowserExecutable(process.env.CHROME ?? null);
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setDelayRenderTimeoutInMilliseconds(120000);
