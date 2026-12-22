import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      let friendlyText = 'No se pudo cargar esta sección. Recarga la página para continuar.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          if (parsed.error.toLowerCase().includes('permission')) {
            friendlyText =
              'No tienes permiso para acceder o guardar este registro. Verifica que tu sesión de Google siga activa.';
          } else if (parsed.error.toLowerCase().includes('quota')) {
            friendlyText =
              'Se alcanzó temporalmente la cuota diaria gratuita de la base de datos. Intenta nuevamente mañana tras el reinicio.';
          } else {
            friendlyText = `Error de sincronización: ${parsed.error}`;
          }
        }
      } catch {
        // Error no JSON; conservar mensaje amigable
      }

      return (
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-white border border-[#E2E6EC] rounded-xl p-6 text-center">
            <div className="w-11 h-11 rounded-lg bg-[#FEF5E7] text-[#B45309] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-semibold text-[#1A1F2B] mb-2">
              Algo salió mal al sincronizar
            </h1>
            <p className="text-sm text-[#4E5869] leading-relaxed mb-5">{friendlyText}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] rounded-lg hover:bg-[#541536] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
