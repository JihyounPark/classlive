import { QRCodeSVG } from 'qrcode.react';
import { joinUrl } from './join-url';
import { t } from '../i18n';

/** 휴대폰 카메라로 찍으면 이 방으로 바로 들어오는 QR 코드. 앱 안에서 그려 주소를 밖에 보내지 않는다. */
export function JoinQr({ code, className }: { code: string; className: string }) {
  return (
    <QRCodeSVG
      value={joinUrl(location, code)}
      size={512}
      level="M"
      marginSize={4}
      title={t('{1}번 방 입장 QR 코드', code)}
      className={`h-auto rounded-2xl border border-line ${className}`}
    />
  );
}
