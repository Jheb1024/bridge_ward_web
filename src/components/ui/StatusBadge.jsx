import React from 'react';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function StatusBadge({ status }) {
  const getProps = () => {
    switch (status) {
      case 'viven': return { icon: <CheckCircle size={14} />, type: 'success', text: 'Aún Vive' };
      case 'fallecieron': return { icon: <XCircle size={14} />, type: 'danger', text: 'Falleció' };
      case 'mudaron': return { icon: <AlertCircle size={14} />, type: 'warning', text: 'Se Mudó' };
      default: return { icon: <AlertCircle size={14} />, type: 'secondary', text: 'Desconocido' };
    }
  };

  const props = getProps();

  return (
    <span className={`badge badge-${props.type}`}>
      {props.icon} {props.text}
    </span>
  );
}
