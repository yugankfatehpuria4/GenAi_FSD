/* eslint-disable react-refresh/only-export-components */
import { createContext,useState } from "react";
export const InterviewContext = createContext();
export const InterviewProvider = ({ children }) => {
    const [loading, setloading] = useState(false)
    const [report, setreport] = useState(null)
    const [reports, setreports] = useState([])

    return (
        <InterviewContext.Provider value={{ loading, setloading, report, setreport, reports, setreports }}>
            {children}
        </InterviewContext.Provider>
    )
}


// export default { InterviewContext, InterviewProvider };